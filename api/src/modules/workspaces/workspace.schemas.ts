import { z } from "zod";
import { MEMBERSHIP_ROLES } from "../../models/Membership.js";

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.enum(["personal", "team"]).default("team"),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().min(1).max(120).optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "editor", "viewer"]),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(MEMBERSHIP_ROLES.filter((r) => r !== "owner") as ["admin", "editor", "viewer"]),
});

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().optional(),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
