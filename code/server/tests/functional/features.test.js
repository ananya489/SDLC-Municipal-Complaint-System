/*
Session 12 - functional tests: complete features as each user role experiences them.
Covers the workflows that the Session 11 report listed as untested.
*/
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import User from "../../models/User.js";
import { PASSWORD, startWorld, tomorrow, VALID } from "./helpers.js";

let w;
beforeAll(async () => { w = await startWorld(); }, 60000);
afterAll(async () => { await w?.stop(); });

describe("Complaint lifecycle", () => {
  it("FT-01 | FR-07..FR-40 | complaint goes from submission to feedback and reopening", async () => {
    const created = await w.call("citizen", "post", "/complaints", VALID);
    expect(created.status).toBe(201);
    expect(created.body.data.complaint.complaintId).toMatch(/^MCMS-\d{4}-\d{6}$/);
    const url = `/complaints/${created.body.data.complaint._id}`;
    const steps = [
      ["officer", "patch", "/verify", { decision: "approve", remarks: "Confirmed" }],
      ["officer", "patch", "/assign", { departmentId: w.sanitation._id, workerId: w.users.worker._id, priority: "High", deadline: tomorrow() }],
      ["worker", "patch", "/progress", { status: "In Progress", remarks: "Started" }],
      ["worker", "patch", "/progress", { status: "Resolution Submitted", resolutionNotes: "Cleaned" }],
      ["officer", "patch", "/review-resolution", { decision: "approve" }]
    ];
    for (const [who, method, path, body] of steps) expect((await w.call(who, method, url + path, body)).status, path).toBe(200);
    expect((await w.call("citizen", "post", `${url}/feedback`, { rating: 4, comments: "Good" })).status).toBe(201);
    expect((await w.call("citizen", "post", `${url}/reopen`, { reason: "Full again" })).status).toBe(200);
    const { data } = (await w.call("citizen", "get", url)).body;
    expect(data.history.map(h => h.newStatus)).toEqual(["Submitted", "Verified", "Assigned", "In Progress", "Resolution Submitted", "Resolved", "Reopened"]);
    expect(data.history.every(h => h.updatedBy.name && h.createdAt)).toBe(true);
    expect(data.complaint).toMatchObject({ status: "Reopened", priority: "High", reopenedReason: "Full again" });
    expect(data.feedback).toMatchObject({ rating: 4, comments: "Good" });
  });
});

describe("Accounts and profile", () => {
  it("FT-02 | FR-05 | passwords are stored as bcrypt hashes", async () => {
    await w.call(null, "post", "/auth/register", { name: "Hash", email: "hash@test.local", password: PASSWORD });
    const user = await User.findOne({ email: "hash@test.local" }).select("+passwordHash");
    expect(user.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });
  it("FT-03 | FR-04 | self-registration cannot create an administrator", async () => {
    const response = await w.call(null, "post", "/auth/register", { name: "X", email: "x@test.local", password: PASSWORD, role: "Administrator" });
    expect(response.body.data.user.role).toBe("Citizen");
  });
  it("FT-04 | FR-01 | profile can be edited but role and email cannot", async () => {
    await w.call("citizen2", "patch", "/auth/profile", { phone: "9000000009", role: "Administrator", email: "hacked@test.local" });
    const { data } = (await w.call("citizen2", "get", "/auth/profile")).body;
    expect(data).toMatchObject({ phone: "9000000009", role: "Citizen", email: "citizen2@test.local" });
  });
});

describe("Ownership", () => {
  it("FT-05 | FR-22 | a citizen lists only their own complaints", async () => {
    await w.complaintIn("Submitted", { citizen: w.users.citizen2._id });
    const { data } = (await w.call("citizen2", "get", "/complaints")).body;
    expect(data).toHaveLength(1);
    expect(data[0].citizen.email).toBe("citizen2@test.local");
  });
  it("FT-06 | FR-27 | a worker cannot open or update another worker's task", async () => {
    const { _id } = await w.complaintIn("Assigned");
    expect((await w.call("worker2", "get", `/complaints/${_id}`)).status).toBe(403);
    expect((await w.call("worker2", "patch", `/complaints/${_id}/progress`, { status: "In Progress" })).status).toBe(403);
    expect((await w.call("worker2", "get", "/complaints")).body.data).toHaveLength(0);
  });
  it("FT-07 | BR-09 | a citizen cannot rate or reopen someone else's complaint", async () => {
    const { _id } = await w.complaintIn("Resolved");
    expect((await w.call("citizen2", "post", `/complaints/${_id}/feedback`, { rating: 1 })).status).toBe(403);
    expect((await w.call("citizen2", "post", `/complaints/${_id}/reopen`, { reason: "x" })).status).toBe(403);
  });
});

describe("Assignment rules", () => {
  it.each([
    ["FT-08", "FR-18", "worker from another department is refused", () => ({ workerId: w.users.worker2._id })],
    ["FT-09", "FR-20", "past deadline is refused", () => ({ deadline: "2020-01-01" })],
    ["FT-10", "FR-19", "missing worker is refused", () => ({ workerId: undefined })],
    ["FT-11", "FR-19", "non-worker account is refused", () => ({ workerId: w.users.citizen._id })]
  ])("%s | %s | %s", async (_id, _req, _title, change) => {
    const complaint = await w.complaintIn("Verified");
    const body = { departmentId: w.sanitation._id, workerId: w.users.worker._id, deadline: tomorrow(), ...change() };
    expect((await w.call("officer", "patch", `/complaints/${complaint._id}/assign`, body)).status).toBe(400);
  });
  it("FT-12 | BR-07 | resolution without evidence or notes is refused", async () => {
    const { _id } = await w.complaintIn("In Progress");
    expect((await w.call("worker", "patch", `/complaints/${_id}/progress`, { status: "Resolution Submitted" })).status).toBe(400);
  });
});

describe("Notifications", () => {
  it("FT-13 | FR-35 | citizen and worker are notified, and can mark notifications read", async () => {
    const complaint = await w.complaintIn("Verified");
    await w.call("officer", "patch", `/complaints/${complaint._id}/assign`, { departmentId: w.sanitation._id, workerId: w.users.worker._id });
    for (const who of ["citizen", "worker"]) {
      const before = (await w.call(who, "get", "/notifications")).body.data;
      expect(before.some(n => n.message.includes(complaint.complaintId) && !n.read), who).toBe(true);
      await w.call(who, "patch", "/notifications/read");
      expect((await w.call(who, "get", "/notifications")).body.data.every(n => n.read)).toBe(true);
    }
  });
});

describe("Search, dashboards and reports", () => {
  it("FT-14 | FR-41 | officer finds a complaint by its ID", async () => {
    const complaint = await w.complaintIn("Submitted");
    const { data } = (await w.call("officer", "get", `/complaints?search=${complaint.complaintId}`)).body;
    expect(data.map(c => c._id)).toContain(String(complaint._id));
    expect(data.every(c => c.complaintId.startsWith(complaint.complaintId))).toBe(true);
  });
  it("FT-15 | FR-42 | list filters by status and category", async () => {
    await w.complaintIn("Rejected", { category: "Water" });
    const { data } = (await w.call("officer", "get", "/complaints?status=Rejected&category=Water")).body;
    expect(data).toHaveLength(1);
  });
  it("FT-16 | FR-43 | citizen dashboard matches the citizen's complaints", async () => {
    const own = (await w.call("citizen", "get", "/complaints")).body.data;
    const { data } = (await w.call("citizen", "get", "/dashboard")).body;
    expect(data.total).toBe(own.length);
    expect(data.resolved).toBe(own.filter(c => ["Resolved", "Closed"].includes(c.status)).length);
    expect(data.recent.length).toBe(Math.min(10, own.length));
  });
  it("FT-17 | FR-45 | worker dashboard matches the worker's tasks", async () => {
    const tasks = (await w.call("worker", "get", "/complaints")).body.data;
    const { data } = (await w.call("worker", "get", "/dashboard")).body;
    expect(data.assigned).toBe(tasks.length);
    expect(data.inProgress).toBe(tasks.filter(c => c.status === "In Progress").length);
  });
  it("FT-18 | FR-46 | administrator reports add up to the total", async () => {
    const overview = (await w.call("admin", "get", "/admin/complaints")).body.data;
    expect(overview.byStatus.reduce((sum, s) => sum + s.count, 0)).toBe(overview.total);
    expect((await w.call("admin", "get", "/admin/reports")).body.data.feedback.averageRating).toBe(4);
  });
});

describe("Administration", () => {
  it("FT-19 | FR-49 | department can be created and renamed", async () => {
    const created = await w.call("admin", "post", "/admin/departments", { name: "Parks" });
    expect(created.status).toBe(201);
    const renamed = await w.call("admin", "patch", `/admin/departments/${created.body.data._id}`, { name: "Parks and Gardens" });
    expect(renamed.body.data.name).toBe("Parks and Gardens");
  });
  it("FT-20 | FR-48 | a deactivated user loses access at once and cannot log in", async () => {
    const id = w.users.worker2._id;
    await w.call("admin", "patch", `/admin/users/${id}`, { active: false });
    expect((await w.call("worker2", "get", "/dashboard")).status).toBe(403);
    expect((await w.call(null, "post", "/auth/login", { email: "worker2@test.local", password: PASSWORD })).status).toBe(401);
  });
});

describe("AI suggestions", () => {
  it("FT-21 | AI-FR-02 | urgent wording is given High priority", async () => {
    const { data } = (await w.call("citizen", "post", "/complaints", { ...VALID, description: "urgent, drain overflow" })).body;
    expect(data.complaint.priority).toBe("High");
    expect(data.complaint.category).toBe("Garbage");
  });
});
