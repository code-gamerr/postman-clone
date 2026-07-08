import { Schema, model, Types } from "mongoose";

const auditLogSchema = new Schema(
  {
    workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
    actorId: { type: Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true },
    targetId: { type: Types.ObjectId, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ workspaceId: 1, createdAt: -1, _id: -1 });

export type AuditLogDocument = {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  actorId: Types.ObjectId;
  action: string;
  targetType: string;
  targetId: Types.ObjectId;
  metadata: Record<string, unknown>;
  createdAt: Date;
};

export const AuditLog = model<AuditLogDocument>("AuditLog", auditLogSchema);
