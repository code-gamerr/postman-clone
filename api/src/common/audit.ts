import { Types } from "mongoose";
import { AuditLog } from "../models/AuditLog.js";

export async function writeAuditLog(input: {
  workspaceId: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}) {
  await AuditLog.create({
    workspaceId: new Types.ObjectId(input.workspaceId),
    actorId: new Types.ObjectId(input.actorId),
    action: input.action,
    targetType: input.targetType,
    targetId: new Types.ObjectId(input.targetId),
    metadata: input.metadata ?? {},
  });
}
