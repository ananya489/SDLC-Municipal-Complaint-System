import { describe, it, expect } from "vitest";
import { validateComplaintStatus } from "../../services/statusService.js";

describe("validateComplaintStatus", () => {
  it("allows a valid Submitted to Verified transition", () => expect(validateComplaintStatus("Submitted","Verified")).toBe(true));
  it("allows a valid Verified to Assigned transition", () => expect(validateComplaintStatus("Verified","Assigned")).toBe(true));
  it("rejects an invalid Closed to Submitted transition", () => expect(validateComplaintStatus("Closed","Submitted")).toBe(false));
  it("rejects an unknown status", () => expect(validateComplaintStatus("Submitted","Unknown")).toBe(false));
});
