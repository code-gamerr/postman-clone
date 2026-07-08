import type { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { AppError } from "../errors.js";
import { roleMeetsMinimum } from "../rbac.js";
import { Collection } from "../../models/Collection.js";
import { Folder } from "../../models/Folder.js";
import { Membership, type MembershipRole } from "../../models/Membership.js";
import { Request as ApiRequest } from "../../models/Request.js";

export type ResourceContext = {
  workspaceId: string;
  collectionId: string;
  role: MembershipRole;
};

declare global {
  namespace Express {
    interface Request {
      resource?: ResourceContext;
    }
  }
}

async function membershipForWorkspace(userId: string, workspaceId: string) {
  return Membership.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    userId: new Types.ObjectId(userId),
  }).lean();
}

export async function resolveCollectionWorkspace(collectionId: string) {
  if (!Types.ObjectId.isValid(collectionId)) return null;
  const collection = await Collection.findById(collectionId).lean();
  if (!collection) return null;
  return { collection, workspaceId: collection.workspaceId.toString() };
}

export async function resolveFolderCollection(folderId: string) {
  if (!Types.ObjectId.isValid(folderId)) return null;
  const folder = await Folder.findById(folderId).lean();
  if (!folder) return null;
  return resolveCollectionWorkspace(folder.collectionId.toString());
}

export async function resolveRequestCollection(requestId: string) {
  if (!Types.ObjectId.isValid(requestId)) return null;
  const request = await ApiRequest.findById(requestId).lean();
  if (!request) return null;
  return resolveCollectionWorkspace(request.collectionId.toString());
}

export function requireWorkspaceCollectionRole(minimumRole: MembershipRole, workspaceIdParam = "id") {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user?.id) return next(new AppError("UNAUTHENTICATED", "Authentication required", 401));

    const rawWsId = req.params[workspaceIdParam];
    const workspaceId = Array.isArray(rawWsId) ? rawWsId[0] : rawWsId;
    if (!workspaceId) return next(new AppError("VALIDATION_ERROR", "Workspace id required", 400));

    const membership = await membershipForWorkspace(req.user.id, workspaceId);
    if (!membership) return next(new AppError("NOT_FOUND", "Workspace not found", 404));
    if (!roleMeetsMinimum(membership.role, minimumRole)) {
      return next(new AppError("FORBIDDEN", "Insufficient permissions", 403));
    }

    req.resource = { workspaceId, collectionId: "", role: membership.role };
    return next();
  };
}

function requireResourceRole(
  minimumRole: MembershipRole,
  resolver: (id: string) => Promise<{ workspaceId: string; collectionId: string } | null>,
  idParam: string,
) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user?.id) return next(new AppError("UNAUTHENTICATED", "Authentication required", 401));

    const rawId = req.params[idParam];
    const resourceId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!resourceId) return next(new AppError("VALIDATION_ERROR", "Resource id required", 400));

    const resolved = await resolver(resourceId);
    if (!resolved) return next(new AppError("NOT_FOUND", "Resource not found", 404));

    const membership = await membershipForWorkspace(req.user.id, resolved.workspaceId);
    if (!membership) return next(new AppError("NOT_FOUND", "Resource not found", 404));
    if (!roleMeetsMinimum(membership.role, minimumRole)) {
      return next(new AppError("FORBIDDEN", "Insufficient permissions", 403));
    }

    req.resource = {
      workspaceId: resolved.workspaceId,
      collectionId: resolved.collectionId,
      role: membership.role,
    };
    return next();
  };
}

export const requireCollectionAccess = (role: MembershipRole) =>
  requireResourceRole(role, async (id) => {
    const result = await resolveCollectionWorkspace(id);
    return result ? { workspaceId: result.workspaceId, collectionId: id } : null;
  }, "id");

export const requireFolderAccess = (role: MembershipRole) =>
  requireResourceRole(role, async (id) => {
    const folder = await Folder.findById(id).lean();
    if (!folder) return null;
    const result = await resolveCollectionWorkspace(folder.collectionId.toString());
    return result ? { workspaceId: result.workspaceId, collectionId: folder.collectionId.toString() } : null;
  }, "id");

export const requireRequestAccess = (role: MembershipRole) =>
  requireResourceRole(role, async (id) => {
    const request = await ApiRequest.findById(id).lean();
    if (!request) return null;
    const result = await resolveCollectionWorkspace(request.collectionId.toString());
    return result ? { workspaceId: result.workspaceId, collectionId: request.collectionId.toString() } : null;
  }, "id");
