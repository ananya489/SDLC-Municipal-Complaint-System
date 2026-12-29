/* Shared fixtures for the Session 12 functional suites. Each test file gets its own in-memory MongoDB. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../../app.js";
import { connectDatabase } from "../../config/db.js";
import User from "../../models/User.js";
import Department from "../../models/Department.js";
import Complaint from "../../models/Complaint.js";

export const PASSWORD = "Password@123";
export const VALID = { title: "Overflowing bin", description: "Bin not emptied for a week", category: "Garbage", location: "Ward 2" };
const uploadDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");

/** Starts the database and creates one account per role, plus a second citizen, worker and department. */
export async function startWorld() {
  const mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri());
  await Promise.all([User.init(), Department.init(), Complaint.init()]);
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const [sanitation, roads] = await Department.create([{ name: "Sanitation" }, { name: "Roads" }], { ordered: true });
  const accounts = {
    citizen: { role: "Citizen" }, citizen2: { role: "Citizen" },
    officer: { role: "Municipal Officer", department: sanitation._id },
    worker: { role: "Field Worker", department: sanitation._id },
    worker2: { role: "Field Worker", department: roads._id },
    admin: { role: "Administrator" }
  };
  const users = {}, tokens = {};
  for (const [key, extra] of Object.entries(accounts)) {
    users[key] = await User.create({ name: key, email: `${key}@test.local`, passwordHash, ...extra });
    tokens[key] = (await request(app).post("/api/auth/login").send({ email: `${key}@test.local`, password: PASSWORD })).body.data.token;
  }
  const uploaded = [];
  /** Sends a JSON request as the given account; pass null for an anonymous request. */
  const call = (who, method, url, body) => {
    const pending = request(app)[method](`/api${url}`);
    if (who) pending.set("Authorization", `Bearer ${tokens[who]}`);
    return body === undefined ? pending : pending.send(body);
  };
  /** Submits a complaint with evidence. files: [{ data, filename, contentType }] */
  const upload = async files => {
    const pending = request(app).post("/api/complaints").set("Authorization", `Bearer ${tokens.citizen}`);
    for (const [key, value] of Object.entries(VALID)) pending.field(key, value);
    for (const { data, ...options } of files) pending.attach("evidence", data, options);
    const response = await pending;
    uploaded.push(...(response.body.data?.complaint?.evidence || []));
    return response;
  };
  /** Creates a complaint directly in a given state, bypassing the API. */
  let sequence = 0;
  const complaintIn = (status, extra = {}) => Complaint.create({
    ...VALID, complaintId: `MCMS-TEST-${++sequence}`, citizen: users.citizen._id, status,
    ...(["Submitted", "Under Review", "Verified", "Rejected"].includes(status) ? {} : { department: sanitation._id, assignedWorker: users.worker._id }),
    ...extra
  });
  const stop = async () => {
    for (const url of uploaded) fs.rmSync(path.join(uploadDir, path.basename(url)), { force: true });
    await mongoose.disconnect();
    await mongo.stop();
  };
  return { users, tokens, sanitation, roads, call, upload, complaintIn, stop };
}

export const tomorrow = () => new Date(Date.now() + 86400000).toISOString();
