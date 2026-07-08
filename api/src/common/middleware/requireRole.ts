import type { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { AppError } from "../errors.js";
import { roleMeetsMinimum } from "../rbac.js";
import { Membership, type MembershipRole } from "../../models/Membership.js";

export type WorkspaceContext = {
  workspaceId: string;
  role: MembershipRole;
  membershipId: string;
};

declare global {
  namespace Express {
    interface Request {
      workspace?: WorkspaceContext;
    }
  }
}

export async function loadMembership(userId: string, workspaceId: string) {
  if (!Types.ObjectId.isValid(workspaceId)) return null;
  const membership = await Membership.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    userId: new Types.ObjectId(userId),
  }).lean();
  return membership;
}

export function requireRole(minimumRole: MembershipRole, workspaceIdParam = "id") {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user?.id) {
      return next(new AppError("UNAUTHENTICATED", "Authentication required", 401));
    }

    const rawId = req.params[workspaceIdParam];
    const workspaceId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!workspaceId) {
      return next(new AppError("VALIDATION_ERROR", "Workspace id is required", 400));
    }

    const membership = await loadMembership(req.user.id, workspaceId);
    if (!membership) {
      return next(new AppError("NOT_FOUND", "Workspace not found", 404));
    }

    if (!roleMeetsMinimum(membership.role, minimumRole)) {
      return next(new AppError("FORBIDDEN", "Insufficient permissions", 403));
    }

    req.workspace = {
      workspaceId,
      role: membership.role,
      membershipId: membership._id.toString(),
    };
    return next();
  };
}
