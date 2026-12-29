/*
Session 12 - black-box tests of the REST API. Cases come from the SRS, not from the code.
Title format: ID | requirement | technique | description
EP = equivalence partitioning, BVA = boundary value analysis, DT = decision table, ST = state transition
*/
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startWorld, tomorrow, VALID } from "./helpers.js";

let w;
beforeAll(async () => { w = await startWorld(); }, 60000);
afterAll(async () => { await w?.stop(); });

describe("Registration and login", () => {
  let n = 0;
  const person = extra => ({ name: "New Citizen", email: `new${++n}@test.local`, password: "Password@123", ...extra });
  it.each([
    ["BB-01", "FR-01", "EP", "valid registration is accepted", {}, 201],
    ["BB-02", "FR-01", "EP", "missing name is rejected", { name: "" }, 400],
    ["BB-03", "FR-01", "EP", "missing email is rejected", { email: "" }, 400],
    ["BB-04", "FR-01", "BVA", "7-character password is rejected", { password: "Abc@123" }, 400],
    ["BB-05", "FR-01", "BVA", "8-character password is accepted", { password: "Abcd@123" }, 201],
    ["BB-06", "FR-01", "BVA", "9-character password is accepted", { password: "Abcde@123" }, 201],
    ["BB-07", "FR-01", "EP", "duplicate email is rejected, ignoring case", { email: "CITIZEN@test.local" }, 409]
  ])("%s | %s | %s | %s", async (_id, _req, _technique, _title, change, status) => {
    expect((await w.call(null, "post", "/auth/register", person(change))).status).toBe(status);
  });
  it("BB-08 | FR-06 | EP | wrong password and unknown email give the same message", async () => {
    const wrong = await w.call(null, "post", "/auth/login", { email: "citizen@test.local", password: "Wrong@1234" });
    const unknown = await w.call(null, "post", "/auth/login", { email: "nobody@test.local", password: "Wrong@1234" });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body.message).toBe(unknown.body.message);
  });
  it("BB-09 | NFR-12 | EP | missing, malformed and tampered tokens are rejected", async () => {
    expect((await w.call(null, "get", "/dashboard")).status).toBe(401);
    for (const header of ["Bearer abc", `Bearer ${w.tokens.citizen}x`, w.tokens.citizen]) {
      expect((await w.call(null, "get", "/dashboard").set("Authorization", header)).status).toBe(401);
    }
  });
});

describe("Complaint form", () => {
  it.each([
    ["BB-10", "FR-08", "EP", "missing title is rejected", { title: "" }, 400],
    ["BB-11", "FR-08", "EP", "whitespace-only title is rejected", { title: "   " }, 400],
    ["BB-12", "FR-08", "EP", "missing description is rejected", { description: "" }, 400],
    ["BB-13", "FR-08", "EP", "missing location is rejected", { location: "" }, 400],
    ["BB-14", "BR-03", "EP", "unknown category is rejected", { category: "Noise" }, 400],
    ["BB-15", "FR-08", "BVA", "1-character title is accepted", { title: "A" }, 201],
    ["BB-16", "FR-08", "BVA", "150-character title is accepted", { title: "a".repeat(150) }, 201],
    ["BB-17", "FR-08", "BVA", "151-character title is rejected", { title: "a".repeat(151) }, 400],
    ["BB-18", "FR-08", "BVA", "3000-character description is accepted", { description: "a".repeat(3000) }, 201],
    ["BB-19", "FR-08", "BVA", "3001-character description is rejected", { description: "a".repeat(3001) }, 400],
    ["BB-20", "FR-08", "BVA", "500-character location is accepted", { location: "a".repeat(500) }, 201]
  ])("%s | %s | %s | %s", async (_id, _req, _technique, _title, change, status) => {
    expect((await w.call("citizen", "post", "/complaints", { ...VALID, ...change })).status).toBe(status);
  });
  it("BB-21 | BR-03 | EP | every implemented category is accepted", async () => {
    for (const category of ["Garbage", "Road", "Water", "Drainage", "Street Light", "Other"]) {
      expect((await w.call("citizen", "post", "/complaints", { ...VALID, category })).status).toBe(201);
    }
  });
});

describe("Evidence upload", () => {
  const png = (bytes = 16) => ({ data: Buffer.alloc(bytes), filename: "photo.png", contentType: "image/png" });
  const MB5 = 5 * 1024 * 1024;
  it.each([
    ["BB-22", "FR-11", "EP", "PNG evidence is accepted", () => [png()], 201],
    ["BB-23", "FR-11", "EP", "text file is rejected", () => [{ data: Buffer.from("x"), filename: "a.txt", contentType: "text/plain" }], 400],
    ["BB-24", "FR-11", "BVA", "file of exactly 5 MB is accepted", () => [png(MB5)], 201],
    ["BB-25", "FR-11", "BVA", "file of 5 MB + 1 byte is rejected", () => [png(MB5 + 1)], 400],
    ["BB-26", "FR-11", "BVA", "5 files are accepted", () => Array.from({ length: 5 }, () => png()), 201],
    ["BB-27", "FR-11", "BVA", "6 files are rejected", () => Array.from({ length: 6 }, () => png()), 400]
  ])("%s | %s | %s | %s", async (_id, _req, _technique, _title, files, status) => {
    expect((await w.upload(files())).status).toBe(status);
  });
});

describe("Feedback rating", () => {
  it.each([
    ["BB-28", 0, 400], ["BB-29", 1, 201], ["BB-30", 5, 201], ["BB-31", 6, 400], ["BB-32", 3.5, 400], ["BB-33", "abc", 400]
  ])("%s | FR-38 | BVA | rating %s returns %i", async (_id, rating, status) => {
    const complaint = await w.complaintIn("Resolved");
    expect((await w.call("citizen", "post", `/complaints/${complaint._id}/feedback`, { rating })).status).toBe(status);
  });
});

describe("Role permissions", () => {
  /* Decision table: true means the role may use the endpoint, so the answer must not be 403. */
  const id = "0".repeat(24);
  it.each([
    ["BB-34", "BR-01", "post", "/complaints", { citizen: true }],
    ["BB-35", "BR-04", "patch", `/complaints/${id}/verify`, { officer: true }],
    ["BB-36", "BR-05", "patch", `/complaints/${id}/assign`, { officer: true }],
    ["BB-37", "BR-06", "patch", `/complaints/${id}/progress`, { worker: true }],
    ["BB-38", "BR-08", "patch", `/complaints/${id}/review-resolution`, { officer: true }],
    ["BB-39", "BR-09", "post", `/complaints/${id}/feedback`, { citizen: true }],
    ["BB-40", "BR-10", "post", `/complaints/${id}/reopen`, { citizen: true }],
    ["BB-41", "FR-53", "get", "/admin/users", { admin: true }],
    ["BB-42", "FR-53", "post", "/admin/departments", { admin: true }],
    ["BB-43", "FR-53", "get", "/admin/reports", { admin: true }],
    ["BB-44", "FR-04", "get", "/complaints/workers", { officer: true, admin: true }]
  ])("%s | %s | DT | %s %s follows the role table", async (_id, _req, method, url, allowed) => {
    for (const role of ["citizen", "officer", "worker", "admin"]) {
      const { status } = await w.call(role, method, url, method === "get" ? undefined : {});
      expect(status === 403, `${role} got ${status}`).toBe(!allowed[role]);
    }
    expect((await w.call(null, method, url)).status).toBe(401);
  });
});

describe("Complaint status transitions", () => {
  const act = {
    verify: id => w.call("officer", "patch", `/complaints/${id}/verify`, { decision: "approve" }),
    reject: id => w.call("officer", "patch", `/complaints/${id}/verify`, { decision: "reject", remarks: "Duplicate" }),
    assign: id => w.call("officer", "patch", `/complaints/${id}/assign`, { departmentId: w.sanitation._id, workerId: w.users.worker._id, deadline: tomorrow() }),
    start: id => w.call("worker", "patch", `/complaints/${id}/progress`, { status: "In Progress" }),
    submit: id => w.call("worker", "patch", `/complaints/${id}/progress`, { status: "Resolution Submitted", resolutionNotes: "Fixed" }),
    approve: id => w.call("officer", "patch", `/complaints/${id}/review-resolution`, { decision: "approve" }),
    sendBack: id => w.call("officer", "patch", `/complaints/${id}/review-resolution`, { decision: "reject", remarks: "Not fixed" }),
    reopen: id => w.call("citizen", "post", `/complaints/${id}/reopen`, { reason: "Problem is back" })
  };
  it.each([
    ["BB-45", "FR-15", "Submitted", "verify", "Verified"],
    ["BB-46", "FR-15", "Submitted", "reject", "Rejected"],
    ["BB-47", "FR-19", "Verified", "assign", "Assigned"],
    ["BB-48", "FR-29", "Assigned", "start", "In Progress"],
    ["BB-49", "FR-32", "In Progress", "submit", "Resolution Submitted"],
    ["BB-50", "FR-33", "Resolution Submitted", "approve", "Resolved"],
    ["BB-51", "FR-34", "Resolution Submitted", "sendBack", "In Progress"],
    ["BB-52", "FR-40", "Resolved", "reopen", "Reopened"],
    ["BB-53", "FR-15", "Rejected", "verify", "refused"],
    ["BB-54", "FR-18", "Rejected", "assign", "refused"],
    ["BB-55", "FR-32", "Assigned", "submit", "refused"],
    ["BB-56", "FR-33", "In Progress", "approve", "refused"],
    ["BB-57", "FR-15", "Resolved", "verify", "refused"],
    ["BB-58", "FR-40", "Submitted", "reopen", "refused"]
  ])("%s | %s | ST | %s + %s -> %s", async (_id, _req, from, action, to) => {
    const complaint = await w.complaintIn(from);
    const refused = to === "refused";
    const response = await act[action](complaint._id);
    expect(response.status).toBe(refused ? 400 : 200);
    const after = await w.call("officer", "get", `/complaints/${complaint._id}`);
    expect(after.body.data.complaint.status).toBe(refused ? from : to);
  });
});
