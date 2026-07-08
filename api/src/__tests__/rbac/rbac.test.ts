import { describe, expect, it } from "vitest";
import { roleMeetsMinimum } from "../../common/rbac.js";
import type { MembershipRole } from "../../models/Membership.js";

const ROLE_ACTION_MATRIX: [MembershipRole, MembershipRole, boolean][] = [
  ["owner", "viewer", true],
  ["owner", "editor", true],
  ["owner", "admin", true],
  ["admin", "editor", true],
  ["admin", "owner", false],
  ["editor", "admin", false],
  ["viewer", "editor", false],
  ["viewer", "viewer", true],
];

describe("RBAC matrix — full enforcement pass", () => {
  it.each(ROLE_ACTION_MATRIX)("role %s on minimum %s is %s", (role, minimum, allowed) => {
    expect(roleMeetsMinimum(role, minimum)).toBe(allowed);
  });

  it("viewer cannot satisfy editor minimum", () => {
    expect(roleMeetsMinimum("viewer", "editor")).toBe(false);
  });

  it("editor cannot satisfy admin minimum", () => {
    expect(roleMeetsMinimum("editor", "admin")).toBe(false);
  });

  it("admin cannot satisfy owner minimum", () => {
    expect(roleMeetsMinimum("admin", "owner")).toBe(false);
  });

  it("owner satisfies all role minimums", () => {
    for (const role of ["viewer", "editor", "admin", "owner"] as MembershipRole[]) {
      expect(roleMeetsMinimum("owner", role)).toBe(true);
    }
  });
});
