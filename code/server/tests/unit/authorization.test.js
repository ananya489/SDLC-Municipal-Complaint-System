import { describe, it, expect } from "vitest";
import { checkUserAuthorization } from "../../utils/authorization.js";

describe("checkUserAuthorization", () => {
  it("allows an explicitly authorized role", () => expect(checkUserAuthorization("Municipal Officer", ["Municipal Officer"])).toBe(true));
  it("denies a role outside the allowed set", () => expect(checkUserAuthorization("Citizen", ["Municipal Officer"])).toBe(false));
  it("denies missing allowed roles", () => expect(checkUserAuthorization("Citizen", null)).toBe(false));
});
