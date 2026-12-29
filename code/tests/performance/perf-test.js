/*
Session 12 - load and stress tests. Needs no running server or MongoDB.

npm run perf:load     expected use: 10, 25 and 50 users with pauses, then list size against response time
npm run perf:stress   beyond expected use: no pauses, up to 800 users, then recovery, login burst and rate limit

Pass criteria: 95th percentile under 3 s (SRS NFR-01) and under 1 % errors (team criterion).
Results are written to tests/performance/results/.
*/
import { fork } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";

const mode = process.argv[2];
if (!["load", "stress"].includes(mode)) { console.error("Usage: node perf-test.js load|stress"); process.exit(1); }

const LIMIT = { p95Ms: 3000, errorPercent: 1 };
const DATASET = 1000;
const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const round = value => Math.round(value * 10) / 10;

const child = fork(new URL("./perf-server.js", import.meta.url));
child.on("exit", code => { if (code) { console.error("The test server stopped unexpectedly"); process.exit(1); } });
const reply = () => new Promise(resolve => child.once("message", resolve));
const ask = message => { const answer = reply(); child.send(message); return answer; };
const target = await reply();
await ask({ seedTo: mode === "load" ? 100 : DATASET });

/** Sends one request. Resolves to { status, ms, bytes, body }; status is an error code such as ECONNREFUSED if there was no reply. */
function send(method, path, { token, body, ip = "10.0.0.1", keepBody = false } = {}) {
  return new Promise(resolve => {
    const started = performance.now();
    const payload = body && JSON.stringify(body);
    const headers = { "X-Forwarded-For": ip };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (payload) { headers["Content-Type"] = "application/json"; headers["Content-Length"] = Buffer.byteLength(payload); }
    const req = http.request({ host: "127.0.0.1", port: target.port, path, method, headers, agent }, res => {
      let bytes = 0; const chunks = [];
      res.on("data", chunk => { bytes += chunk.length; if (keepBody) chunks.push(chunk); });
      res.on("end", () => resolve({ status: res.statusCode, ms: performance.now() - started, bytes, body: keepBody ? JSON.parse(Buffer.concat(chunks)) : null }));
      res.on("error", error => resolve({ status: error.code, ms: performance.now() - started, bytes }));
    });
    req.setTimeout(30000, () => req.destroy(new Error("timeout")));
    req.on("error", error => resolve({ status: error.code || error.message, ms: performance.now() - started, bytes: 0 }));
    req.end(payload);
  });
}

function summarise(samples, seconds) {
  const times = samples.map(s => s.ms).sort((a, b) => a - b);
  const at = q => round(times[Math.min(times.length - 1, Math.ceil(times.length * q) - 1)] ?? 0);
  const failed = samples.filter(s => !(s.status >= 200 && s.status < 300));
  const errors = failed.length;
  const errorTypes = {};
  for (const { name = "", status } of failed) { const key = `${status} ${name}`.trim(); errorTypes[key] = (errorTypes[key] || 0) + 1; }
  const errorPercent = round(errors / samples.length * 100);
  return {
    requests: samples.length, perSecond: round(samples.length / seconds), averageMs: round(times.reduce((a, b) => a + b, 0) / times.length),
    p50Ms: at(0.5), p95Ms: at(0.95), p99Ms: at(0.99), maxMs: at(1), errors, errorPercent, ...(errors && { errorTypes }),
    pass: at(0.95) < LIMIT.p95Ms && errorPercent < LIMIT.errorPercent
  };
}

const login = (email, ip) => send("POST", "/api/auth/login", { body: { email, password: target.password }, ip, keepBody: true });
const officerToken = (await login(target.officer)).body.data.token;
const users = [];
for (const [i, email] of target.citizens.slice(0, 50).entries()) {
  const token = (await login(email, `10.1.0.${i}`)).body.data.token;
  const list = await send("GET", "/api/complaints", { token, ip: `10.1.0.${i}`, keepBody: true });
  users.push({ token, complaint: list.body.data[0]._id });
}

/* Share of requests per action. An officer opens the full list; everything else is a citizen. */
const ACTIONS = [
  ["Citizen dashboard", 25, u => ["GET", "/api/dashboard", { token: u.token }]],
  ["Own complaint list", 25, u => ["GET", "/api/complaints", { token: u.token }]],
  ["Complaint details", 20, u => ["GET", `/api/complaints/${u.complaint}`, { token: u.token }]],
  ["Notifications", 15, u => ["GET", "/api/notifications", { token: u.token }]],
  ["Submit complaint", 10, u => ["POST", "/api/complaints", { token: u.token, body: { title: "Load test", description: "Bin is full", category: "Garbage", location: "Ward 2" } }]],
  ["Officer full list", 5, () => ["GET", "/api/complaints", { token: officerToken }]]
];
const deck = ACTIONS.flatMap(([name, share, build]) => Array.from({ length: share }, () => ({ name, build })));

let nextIp = 0;
const newIp = () => { nextIp++; return `10.${2 + (nextIp >> 16)}.${(nextIp >> 8) & 255}.${nextIp & 255}`; };

/** Runs virtual users for a fixed time. Each one waits thinkMs (+/- 50 %) between requests. */
async function stage(virtualUsers, seconds, thinkMs) {
  const samples = [];
  const started = performance.now();
  const end = started + seconds * 1000;
  await Promise.all(Array.from({ length: virtualUsers }, async (_, i) => {
    const user = users[i % users.length];
    let ip = newIp();
    if (thinkMs) await sleep(Math.random() * thinkMs);
    for (let n = 1; performance.now() < end; n++) {
      if (n % 250 === 0) ip = newIp(); // stay below the 300-request limit per address
      const { name, build } = deck[Math.floor(Math.random() * deck.length)];
      const [method, path, options] = build(user);
      const sample = { name, ...await send(method, path, { ...options, ip }) };
      samples.push(sample);
      if (typeof sample.status !== "number") await sleep(200); // no connection: wait before trying again
      if (thinkMs) await sleep(thinkMs * (0.5 + Math.random()));
    }
  }));
  const { rssMb } = await ask({ stats: true });
  const result = { users: virtualUsers, ...summarise(samples, (performance.now() - started) / 1000), serverMemoryMb: rssMb };
  return { result, samples };
}

const report = {
  mode, date: new Date().toISOString(), criteria: LIMIT,
  machine: { cpu: os.cpus()[0].model.trim(), threads: os.cpus().length, memoryGb: Math.round(os.totalmem() / 2 ** 30), os: os.version(), node: process.version }
};

if (mode === "load") {
  /* List size against response time, one request at a time */
  report.volume = [];
  for (const size of [100, 1000, 5000]) {
    await ask({ seedTo: size });
    const samples = [];
    for (let i = 0; i < 15; i++) samples.push(await send("GET", "/api/complaints", { token: officerToken, ip: `10.250.0.${size % 251}` }));
    const { p50Ms, p95Ms } = summarise(samples, 1);
    report.volume.push({ complaints: size, responseKb: Math.round(samples[0].bytes / 1024), p50Ms, p95Ms });
  }
  console.table(report.volume);
}

if (mode === "load") {
  report.dataset = 5000;
  report.stages = [];
  let samples;
  for (const count of [10, 25, 50]) {
    const run = await stage(count, 12, 1000);
    report.stages.push(run.result);
    samples = run.samples;
  }
  console.table(report.stages);
  report.byAction = ACTIONS.map(([name]) => ({ action: name, ...summarise(samples.filter(s => s.name === name), 12) }));
  console.table(report.byAction);
} else {
  report.dataset = DATASET;
  report.stages = [];
  for (const count of [25, 50, 100, 200, 400, 600, 800]) report.stages.push((await stage(count, 5, 0)).result);
  console.table(report.stages);
  for (const s of report.stages) if (s.errors) console.log(`${s.users} users:`, s.errorTypes);
  await sleep(1000);
  report.recovery = (await stage(25, 5, 1000)).result;
  console.table([report.recovery]);

  report.loginBurst = [];
  for (const count of [1, 5, 10, 20, 40]) {
    const started = performance.now();
    const burst = Promise.all(Array.from({ length: count }, (_, i) => login(target.citizens[i], newIp())));
    const health = send("GET", "/api/health", { ip: newIp() }); // what everyone else experiences meanwhile
    const samples = await burst;
    report.loginBurst.push({ simultaneousLogins: count, ...summarise(samples, (performance.now() - started) / 1000), otherRequestMs: round((await health).ms) });
  }
  console.table(report.loginBurst);

  const statuses = [];
  for (let i = 0; i < 310; i++) statuses.push((await send("GET", "/api/health", { ip: "10.251.0.1" })).status);
  report.rateLimit = { sent: 310, accepted: statuses.filter(s => s === 200).length, refused429: statuses.filter(s => s === 429).length, firstRefused: statuses.indexOf(429) + 1 };
  console.table([report.rateLimit]);
}

const folder = new URL("./results/", import.meta.url);
fs.mkdirSync(folder, { recursive: true });
fs.writeFileSync(new URL(`${mode}.json`, folder), JSON.stringify(report, null, 2) + "\n");
child.send({ stop: true });
agent.destroy();
const failed = report.stages.filter(s => !s.pass);
console.log(failed.length ? `Criteria missed at: ${failed.map(s => `${s.users} users`).join(", ")}` : "All stages met the criteria.");
if (mode === "load" && failed.length) process.exitCode = 1; // stress is meant to find the limit, so it never fails the run
