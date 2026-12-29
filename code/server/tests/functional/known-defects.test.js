/*
Session 12 - open defects. Every test states the CORRECT behaviour, which the application does not show yet.

npm test              each test is expected to fail, so the suite stays green until a defect is fixed.
npm run test:defects  runs them normally, so every open defect is shown as a real failure.

After fixing a defect its test turns red in `npm test`: change `defect(` to `it(` and it becomes a regression test.
*/
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../../app.js";
import Complaint from "../../models/Complaint.js";
import { startWorld, VALID } from "./helpers.js";

const defect = import.meta.env.MODE === "strict" ? it : it.fails;
let w;
beforeAll(async () => { w = await startWorld(); }, 60000);
afterAll(async () => { await w?.stop(); });

describe("Open defects", () => {
  defect("DEF-01 | FR-15 | citizen cannot set status when submitting", async () => {
    const { data } = (await w.call("citizen", "post", "/complaints", { ...VALID, status: "Resolved" })).body;
    expect(data.complaint.status).toBe("Submitted");
  });
  defect("DEF-02 | FR-16 | rejection without a reason is refused", async () => {
    const { _id } = await w.complaintIn("Submitted");
    expect((await w.call("officer", "patch", `/complaints/${_id}/verify`, { decision: "reject" })).status).toBe(400);
  });
  defect("DEF-03 | FR-15 | unknown verification decision is refused", async () => {
    const { _id } = await w.complaintIn("Submitted");
    expect((await w.call("officer", "patch", `/complaints/${_id}/verify`, { decision: "maybe" })).status).toBe(400);
  });
  defect("DEF-04 | FR-18 | refused assignment leaves the complaint unchanged", async () => {
    const { _id } = await w.complaintIn("Submitted");
    await w.call("officer", "patch", `/complaints/${_id}/assign`, { departmentId: w.sanitation._id, workerId: w.users.worker._id });
    expect((await Complaint.findById(_id)).assignedWorker).toBeNull();
  });
  defect("DEF-05 | NFR-17 | creating a user does not return the password hash", async () => {
    const { data } = (await w.call("admin", "post", "/admin/users", { name: "N", email: "n@test.local", password: "Password@123", role: "Citizen" })).body;
    expect(Object.keys(data)).not.toContain("passwordHash");
  });
  defect("DEF-06 | NFR-10 | role change applies to tokens already issued", async () => {
    await w.call("admin", "patch", `/admin/users/${w.users.worker2._id}`, { role: "Citizen" });
    expect((await w.call("worker2", "patch", `/complaints/${"0".repeat(24)}/progress`, {})).status).toBe(403);
  });
  defect("DEF-07 | NFR-16 | evidence files need a login", async () => {
    const { data } = (await w.upload([{ data: Buffer.from("x"), filename: "a.png", contentType: "image/png" }])).body;
    expect((await request(app).get(data.complaint.evidence[0])).status).toBe(401);
  });
  defect("DEF-08 | NFR-14 | HTML file labelled as PNG is refused", async () => {
    expect((await w.upload([{ data: Buffer.from("<h1>x</h1>"), filename: "a.html", contentType: "image/png" }])).status).toBe(400);
  });
  defect("DEF-09 | FR-33 | resolution cannot be reviewed before it is submitted", async () => {
    const { _id } = await w.complaintIn("Assigned");
    expect((await w.call("officer", "patch", `/complaints/${_id}/review-resolution`, { decision: "reject" })).status).toBe(400);
  });
  defect("DEF-10 | FR-25 | complaint past its deadline is shown as Overdue", async () => {
    const { _id } = await w.complaintIn("Assigned", { deadline: new Date("2020-01-01") });
    expect((await w.call("officer", "get", `/complaints/${_id}`)).body.data.complaint.status).toBe("Overdue");
  });
  defect("DEF-11 | FR-09 | SRS category Parks is accepted", async () => {
    expect((await w.call("citizen", "post", "/complaints", { ...VALID, category: "Parks" })).status).toBe(201);
  });
  defect("DEF-12 | FR-42 | list filters by priority", async () => {
    await w.complaintIn("Submitted", { priority: "Low" });
    const { data } = (await w.call("officer", "get", "/complaints?priority=Low")).body;
    expect(data.every(c => c.priority === "Low")).toBe(true);
  });
  defect("DEF-13 | FR-44 | officer dashboard shows total, resolved and high-priority counts", async () => {
    const { data } = (await w.call("officer", "get", "/dashboard")).body;
    expect(Object.keys(data)).toEqual(expect.arrayContaining(["total", "resolved", "highPriority"]));
  });
  defect("DEF-14 | NFR-13 | malformed complaint ID gives a client error, not 500", async () => {
    expect((await w.call("officer", "get", "/complaints/not-an-id")).status).toBeLessThan(500);
  });
  defect("DEF-15 | NFR-13 | search text '(' does not crash the request", async () => {
    expect((await w.call("officer", "get", "/complaints?search=(")).status).toBe(200);
  });
  defect("DEF-16 | NFR-13 | login without a body gives 400, not 500", async () => {
    expect((await w.call(null, "post", "/auth/login")).status).toBe(400);
  });
  defect("DEF-17 | NFR-13 | 501-character location gives 400, not 500", async () => {
    expect((await w.call("citizen", "post", "/complaints", { ...VALID, location: "a".repeat(501) })).status).toBe(400);
  });
  defect("DEF-18 | FR-49 | duplicate department gives 409, not 500", async () => {
    expect((await w.call("admin", "post", "/admin/departments", { name: "Roads" })).status).toBe(409);
  });
  defect("DEF-19 | FR-01 | invalid email address is refused", async () => {
    expect((await w.call(null, "post", "/auth/register", { name: "N", email: "not-an-email", password: "Password@123" })).status).toBe(400);
  });
  defect("DEF-20 | FR-40 | reopening returns the new status", async () => {
    const { _id } = await w.complaintIn("Resolved");
    expect((await w.call("citizen", "post", `/complaints/${_id}/reopen`, { reason: "Back" })).body.data.status).toBe("Reopened");
  });
  defect("DEF-21 | FR-12 | submission succeeds when the random complaint ID is already taken", async () => {
    // IDs are random 6-digit numbers with no retry. The first two draws are forced to be equal here.
    const random = vi.spyOn(Math, "random").mockReturnValueOnce(0.5).mockReturnValueOnce(0.5);
    const first = await w.call("citizen", "post", "/complaints", VALID);
    const second = await w.call("citizen", "post", "/complaints", VALID);
    random.mockRestore();
    expect([first.status, second.status]).toEqual([201, 201]);
  });
});
