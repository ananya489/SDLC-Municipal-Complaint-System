/*
Repeatable load test. Start the server and MongoDB, then run:
node tests/performance/load-test.js
Set LOAD_URL and LOAD_REQUESTS as needed.
*/
import http from "node:http";

const url = process.env.LOAD_URL || "http://localhost:5000/api/health";
const count = Number(process.env.LOAD_REQUESTS || 100);
const started = performance.now();
let completed = 0;
let failures = 0;
const durations = [];

await Promise.all(Array.from({ length: count }, () => new Promise(resolve => {
  const start = performance.now();
  const req = http.get(url, res => {
    res.resume();
    res.on("end", () => {
      completed++;
      durations.push(performance.now() - start);
      if (res.statusCode >= 400) failures++;
      resolve();
    });
  });
  req.on("error", () => { failures++; completed++; resolve(); });
})));

durations.sort((a,b)=>a-b);
const average = durations.reduce((sum,v)=>sum+v,0)/durations.length;
const p95 = durations[Math.floor(durations.length * 0.95)] || 0;
console.log(JSON.stringify({
  target:url, requests:count, completed, failures,
  averageResponseMs:Number(average.toFixed(2)),
  p95ResponseMs:Number(p95.toFixed(2)),
  elapsedMs:Number((performance.now()-started).toFixed(2))
}, null, 2));
