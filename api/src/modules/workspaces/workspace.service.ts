import { Types } from "mongoose";
import { writeAuditLog } from "../../common/audit.js";
import { randomToken, sha256 } from "../../common/crypto.js";
import { AppError } from "../../common/errors.js";
import { cursorPaginate } from "../../common/pagination.js";
import { config } from "../../config/index.js";
import { logger } from "../../db/logger.js";
import { AuditLog } from "../../models/AuditLog.js";
import { Invite } from "../../models/Invite.js";
import { Membership } from "../../models/Membership.js";
import { User } from "../../models/User.js";
import { Workspace } from "../../models/Workspace.js";
import type {
  CreateWorkspaceInput,
  InviteMemberInput,
  UpdateWorkspaceInput,
} from "./workspace.schemas.js";

function serializeWorkspace(
  workspace: { _id: Types.ObjectId; name: string; type: string; ownerId: Types.ObjectId; createdAt: Date; updatedAt: Date },
  role?: string,
) {
  return {
    id: workspace._id.toString(),
    name: workspace.name,
    type: workspace.type,
    ownerId: workspace.ownerId.toString(),
    role,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
  };
}

export async function createPersonalWorkspace(userId: string, displayName: string) {
  const existing = await Workspace.findOne({ ownerId: new Types.ObjectId(userId), type: "personal" });
  if (existing) return existing;

  const workspace = await Workspace.create({
    name: `${displayName}'s Workspace`,
    type: "personal",
    ownerId: new Types.ObjectId(userId),
  });

  await Membership.create({
    workspaceId: workspace._id,
    userId: new Types.ObjectId(userId),
    role: "owner",
  });

  await writeAuditLog({
    workspaceId: workspace._id.toString(),
    actorId: userId,
    action: "workspace.created",
    targetType: "workspace",
    targetId: workspace._id.toString(),
    metadata: { type: "personal" },
  });

  return workspace;
}

export async function listWorkspaces(userId: string) {
  const memberships = await Membership.find({ userId: new Types.ObjectId(userId) }).lean();
  const workspaceIds = memberships.map((m) => m.workspaceId);
  const roleByWorkspace = new Map(memberships.map((m) => [m.workspaceId.toString(), m.role]));

  const workspaces = await Workspace.find({ _id: { $in: workspaceIds } })
    .sort({ updatedAt: -1 })
    .lean();

  return workspaces.map((w) => serializeWorkspace(w, roleByWorkspace.get(w._id.toString())));
}

export async function createWorkspace(userId: string, input: CreateWorkspaceInput) {
  if (input.type === "personal") {
    const user = await User.findById(userId).lean();
    if (!user) throw new AppError("NOT_FOUND", "User not found", 404);
    const workspace = await createPersonalWorkspace(userId, user.name);
    return serializeWorkspace(workspace, "owner");
  }

  const workspace = await Workspace.create({
    name: input.name.trim(),
    type: "team",
    ownerId: new Types.ObjectId(userId),
  });

  await Membership.create({
    workspaceId: workspace._id,
    userId: new Types.ObjectId(userId),
    role: "owner",
  });

  await writeAuditLog({
    workspaceId: workspace._id.toString(),
    actorId: userId,
    action: "workspace.created",
    targetType: "workspace",
    targetId: workspace._id.toString(),
    metadata: { type: "team" },
  });

  return serializeWorkspace(workspace, "owner");
}

export async function getWorkspace(userId: string, workspaceId: string) {
  const membership = await Membership.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    userId: new Types.ObjectId(userId),
  }).lean();
  if (!membership) throw new AppError("NOT_FOUND", "Workspace not found", 404);

  const workspace = await Workspace.findById(workspaceId).lean();
  if (!workspace) throw new AppError("NOT_FOUND", "Workspace not found", 404);

  return serializeWorkspace(workspace, membership.role);
}

export async function updateWorkspace(userId: string, workspaceId: string, input: UpdateWorkspaceInput) {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) throw new AppError("NOT_FOUND", "Workspace not found", 404);

  if (input.name) workspace.name = input.name.trim();
  await workspace.save();

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "workspace.updated",
    targetType: "workspace",
    targetId: workspaceId,
    metadata: input,
  });

  const membership = await Membership.findOne({
    workspaceId: workspace._id,
    userId: new Types.ObjectId(userId),
  }).lean();

  return serializeWorkspace(workspace.toObject(), membership?.role);
}

export async function deleteWorkspace(userId: string, workspaceId: string) {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) throw new AppError("NOT_FOUND", "Workspace not found", 404);

  if (workspace.ownerId.toString() !== userId) {
    throw new AppError("FORBIDDEN", "Only the workspace owner can delete it", 403);
  }

  if (workspace.type === "personal") {
    throw new AppError("CONFLICT", "Personal workspaces cannot be deleted", 409);
  }

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "workspace.deleted",
    targetType: "workspace",
    targetId: workspaceId,
  });

  await Invite.deleteMany({ workspaceId: workspace._id });
  await Membership.deleteMany({ workspaceId: workspace._id });
  await AuditLog.deleteMany({ workspaceId: workspace._id });
  await workspace.deleteOne();

  return { deleted: true };
}

export async function listMembers(workspaceId: string) {
  const memberships = await Membership.find({ workspaceId: new Types.ObjectId(workspaceId) })
    .populate("userId", "email name avatarUrl")
    .lean();

  return memberships.map((m) => {
    const user = m.userId as unknown as { _id: Types.ObjectId; email: string; name: string; avatarUrl?: string };
    return {
      membershipId: m._id.toString(),
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl ?? null,
      role: m.role,
      joinedAt: m.createdAt,
    };
  });
}

export async function inviteMember(
  actorId: string,
  workspaceId: string,
  input: InviteMemberInput,
) {
  const workspace = await Workspace.findById(workspaceId).lean();
  if (!workspace) throw new AppError("NOT_FOUND", "Workspace not found", 404);
  if (workspace.type === "personal") {
    throw new AppError("CONFLICT", "Cannot invite members to a personal workspace", 409);
  }

  const email = input.email.toLowerCase().trim();
  const existingUser = await User.findOne({ email }).lean();
  if (existingUser) {
    const existingMember = await Membership.findOne({
      workspaceId: new Types.ObjectId(workspaceId),
      userId: existingUser._id,
    });
    if (existingMember) {
      throw new AppError("CONFLICT", "User is already a member of this workspace", 409);
    }
  }

  const pending = await Invite.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    email,
    status: "pending",
    expiresAt: { $gt: new Date() },
  });
  if (pending) {
    throw new AppError("CONFLICT", "An active invite already exists for this email", 409);
  }

  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const invite = await Invite.create({
    workspaceId: new Types.ObjectId(workspaceId),
    email,
    role: input.role,
    tokenHash: sha256(token),
    expiresAt,
    status: "pending",
    invitedBy: new Types.ObjectId(actorId),
  });

  const acceptUrl = `${config.APP_URL}/api/v1/invites/${encodeURIComponent(token)}/accept`;
  logger.info({ email, acceptUrl, workspaceId }, "Workspace invite link (dev stub)");

  await writeAuditLog({
    workspaceId,
    actorId,
    action: "member.invited",
    targetType: "invite",
    targetId: invite._id.toString(),
    metadata: { email, role: input.role },
  });

  return {
    inviteId: invite._id.toString(),
    email,
    role: input.role,
    expiresAt,
    status: invite.status,
  };
}

export async function acceptInvite(userId: string, token: string) {
  const tokenHash = sha256(token);
  const invite = await Invite.findOne({ tokenHash, status: "pending" });
  if (!invite || invite.expiresAt < new Date()) {
    throw new AppError("VALIDATION_ERROR", "Invalid or expired invite", 400);
  }

  const user = await User.findById(userId).lean();
  if (!user || user.email.toLowerCase() !== invite.email) {
    throw new AppError("FORBIDDEN", "Invite email does not match your account", 403);
  }

  const existing = await Membership.findOne({
    workspaceId: invite.workspaceId,
    userId: new Types.ObjectId(userId),
  });
  if (existing) {
    invite.status = "accepted";
    await invite.save();
    return { accepted: true, workspaceId: invite.workspaceId.toString(), alreadyMember: true };
  }

  await Membership.create({
    workspaceId: invite.workspaceId,
    userId: new Types.ObjectId(userId),
    role: invite.role,
  });

  invite.status = "accepted";
  await invite.save();

  await writeAuditLog({
    workspaceId: invite.workspaceId.toString(),
    actorId: userId,
    action: "member.joined",
    targetType: "membership",
    targetId: userId,
    metadata: { role: invite.role, via: "invite" },
  });

  return { accepted: true, workspaceId: invite.workspaceId.toString() };
}

export async function rejectInvite(token: string) {
  const tokenHash = sha256(token);
  const invite = await Invite.findOne({ tokenHash, status: "pending" });
  if (!invite || invite.expiresAt < new Date()) {
    throw new AppError("VALIDATION_ERROR", "Invalid or expired invite", 400);
  }

  invite.status = "rejected";
  await invite.save();

  return { rejected: true };
}

export async function updateMemberRole(
  actorId: string,
  workspaceId: string,
  targetUserId: string,
  role: "admin" | "editor" | "viewer",
) {
  const workspace = await Workspace.findById(workspaceId).lean();
  if (!workspace) throw new AppError("NOT_FOUND", "Workspace not found", 404);

  if (targetUserId === workspace.ownerId.toString()) {
    throw new AppError("FORBIDDEN", "Cannot change the workspace owner's role", 403);
  }

  const membership = await Membership.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    userId: new Types.ObjectId(targetUserId),
  });
  if (!membership) throw new AppError("NOT_FOUND", "Member not found", 404);
  if (membership.role === "owner") {
    throw new AppError("FORBIDDEN", "Cannot change the workspace owner's role", 403);
  }

  const previousRole = membership.role;
  membership.role = role;
  await membership.save();

  await writeAuditLog({
    workspaceId,
    actorId,
    action: "member.role_changed",
    targetType: "membership",
    targetId: membership._id.toString(),
    metadata: { userId: targetUserId, from: previousRole, to: role },
  });

  return { userId: targetUserId, role };
}

export async function removeMember(actorId: string, workspaceId: string, targetUserId: string) {
  const workspace = await Workspace.findById(workspaceId).lean();
  if (!workspace) throw new AppError("NOT_FOUND", "Workspace not found", 404);

  if (targetUserId === workspace.ownerId.toString()) {
    throw new AppError("FORBIDDEN", "Cannot remove the workspace owner", 403);
  }

  const membership = await Membership.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    userId: new Types.ObjectId(targetUserId),
  });
  if (!membership) throw new AppError("NOT_FOUND", "Member not found", 404);
  if (membership.role === "owner") {
    throw new AppError("FORBIDDEN", "Cannot remove the workspace owner", 403);
  }

  await membership.deleteOne();

  await writeAuditLog({
    workspaceId,
    actorId,
    action: "member.removed",
    targetType: "membership",
    targetId: membership._id.toString(),
    metadata: { userId: targetUserId },
  });

  return { removed: true, userId: targetUserId };
}

export async function listAuditLog(workspaceId: string, limit: number, cursor?: string) {
  const { items, nextCursor, hasMore } = await cursorPaginate<{
    _id: Types.ObjectId;
    workspaceId: Types.ObjectId;
    actorId: Types.ObjectId;
    action: string;
    targetType: string;
    targetId: Types.ObjectId;
    metadata: Record<string, unknown>;
    createdAt: Date;
  }>({
    model: AuditLog,
    filter: { workspaceId: new Types.ObjectId(workspaceId) },
    sortField: "createdAt",
    limit,
    cursor,
  });

  return {
    items: items.map((entry) => ({
      id: entry._id.toString(),
      workspaceId: entry.workspaceId.toString(),
      actorId: entry.actorId.toString(),
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId.toString(),
      metadata: entry.metadata,
      createdAt: entry.createdAt,
    })),
    pagination: { nextCursor, hasMore },
  };
}

export async function listActivity(workspaceId: string, limit: number, cursor?: string) {
  const audit = await listAuditLog(workspaceId, limit, cursor);
  return {
    items: audit.items.map((entry) => ({
      type: "audit",
      ...entry,
    })),
    pagination: audit.pagination,
  };
}
