import type { MembershipRole } from "../models/Membership.js";

const ROLE_RANK: Record<MembershipRole, number> = {
  owner: 4,
  admin: 3,
  editor: 2,
  viewer: 1,
};

export function roleMeetsMinimum(role: MembershipRole, minimum: MembershipRole) {
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

export function isAssignableInviteRole(role: string): role is Exclude<MembershipRole, "owner"> {
  return role === "admin" || role === "editor" || role === "viewer";
}
