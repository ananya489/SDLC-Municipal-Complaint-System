import { describe, it, expect } from "vitest";
import { validateComplaint } from "../../validators/complaintValidator.js";

describe("validateComplaint", () => {
  it("accepts a complete valid complaint", () => {
    expect(validateComplaint({ title:"Broken street light", description:"Light is not working", category:"Street Light", location:"Ward 4" }).valid).toBe(true);
  });
  it("reports missing fields", () => {
    expect(validateComplaint({}).valid).toBe(false);
  });
  it("rejects an invalid category", () => {
    expect(validateComplaint({ title:"A", description:"B", category:"Unknown", location:"C" }).errors.category).toBe("Invalid category");
  });
});
