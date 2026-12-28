import "dotenv/config";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../../app.js";
import { connectDatabase } from "../../config/db.js";
import User from "../../models/User.js";
import Department from "../../models/Department.js";
import Complaint from "../../models/Complaint.js";

let mongo;
async function login(email, password) {
  const response = await request(app).post("/api/auth/login").send({ email, password });
  return response.body.data.token;
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri());
});
beforeEach(async () => {
  await Promise.all([Complaint.deleteMany({}), Department.deleteMany({}), User.deleteMany({})]);
  const hash = await bcrypt.hash("Password@123", 12);
  const dept = await Department.create({ name: "Sanitation" });
  await User.create([
    { name:"Citizen", email:"citizen@test.local", passwordHash:hash, role:"Citizen" },
    { name:"Officer", email:"officer@test.local", passwordHash:hash, role:"Municipal Officer", department:dept._id },
    { name:"Worker", email:"worker@test.local", passwordHash:hash, role:"Field Worker", department:dept._id },
    { name:"Admin", email:"admin@test.local", passwordHash:hash, role:"Administrator" }
  ]);
});
afterAll(async () => { await mongoose.disconnect(); if (mongo) await mongo.stop(); });

describe("MCMS integration", () => {
  it("logs in and reads a role-specific dashboard", async () => {
    const token = await login("citizen@test.local","Password@123");
    const response = await request(app).get("/api/dashboard").set("Authorization",`Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.total).toBe(0);
  });
  it("submits a complaint and prevents unauthorized citizen access", async () => {
    const citizenToken = await login("citizen@test.local","Password@123");
    const submission = await request(app).post("/api/complaints").set("Authorization",`Bearer ${citizenToken}`).send({
      title:"Overflowing garbage", description:"Garbage bin is full", category:"Garbage", location:"Ward 2"
    });
    expect(submission.status).toBe(201);
    const citizen = await User.findOne({ email:"citizen@test.local" });
    const secondCitizen = await User.create({ name:"Second", email:"second@test.local", passwordHash:await bcrypt.hash("Password@123",12), role:"Citizen" });
    const secondToken = await login("second@test.local","Password@123");
    const response = await request(app).get(`/api/complaints/${submission.body.data.complaint._id}`).set("Authorization",`Bearer ${secondToken}`);
    expect(response.status).toBe(403);
  });
  it("verifies and assigns a complaint to a field worker", async () => {
    const officerToken = await login("officer@test.local","Password@123");
    const citizenToken = await login("citizen@test.local","Password@123");
    const submission = await request(app).post("/api/complaints").set("Authorization",`Bearer ${citizenToken}`).send({ title:"Road damage", description:"Large pothole", category:"Road", location:"Ward 1" });
    const verification = await request(app).patch(`/api/complaints/${submission.body.data.complaint._id}/verify`).set("Authorization",`Bearer ${officerToken}`).send({ decision:"approve", remarks:"Verified" });
    expect(verification.status).toBe(200);
    const dept = await Department.findOne({ name:"Sanitation" });
    const worker = await User.findOne({ email:"worker@test.local" });
    const assignment = await request(app).patch(`/api/complaints/${submission.body.data.complaint._id}/assign`).set("Authorization",`Bearer ${officerToken}`).send({ departmentId:dept._id, workerId:worker._id, priority:"High", deadline:new Date(Date.now()+86400000).toISOString() });
    expect(assignment.status).toBe(200);
    expect(assignment.body.data.status).toBe("Assigned");
  });
  it("records status history and completes resolution review", async () => {
    const officerToken = await login("officer@test.local","Password@123");
    const workerToken = await login("worker@test.local","Password@123");
    const citizenToken = await login("citizen@test.local","Password@123");
    const submission = await request(app).post("/api/complaints").set("Authorization",`Bearer ${citizenToken}`).send({ title:"Water leak", description:"Pipe leaks", category:"Water", location:"Ward 3" });
    await request(app).patch(`/api/complaints/${submission.body.data.complaint._id}/verify`).set("Authorization",`Bearer ${officerToken}`).send({ decision:"approve" });
    const dept = await Department.findOne();
    const worker = await User.findOne({ email:"worker@test.local" });
    await request(app).patch(`/api/complaints/${submission.body.data.complaint._id}/assign`).set("Authorization",`Bearer ${officerToken}`).send({ departmentId:dept._id, workerId:worker._id, deadline:new Date(Date.now()+86400000).toISOString() });
    await request(app).patch(`/api/complaints/${submission.body.data.complaint._id}/progress`).set("Authorization",`Bearer ${workerToken}`).send({ status:"In Progress", remarks:"Started" });
    const resolution = await request(app).patch(`/api/complaints/${submission.body.data.complaint._id}/progress`).set("Authorization",`Bearer ${workerToken}`).send({ status:"Resolution Submitted", remarks:"Fixed", resolutionNotes:"Pipe repaired" });
    expect(resolution.status).toBe(200);
    const approved = await request(app).patch(`/api/complaints/${submission.body.data.complaint._id}/review-resolution`).set("Authorization",`Bearer ${officerToken}`).send({ decision:"approve", remarks:"Good" });
    expect(approved.status).toBe(200);
  });
});
