import { Schema, model, Types } from "mongoose";

const monitorSchema = new Schema(
  {
    collectionId: { type: Types.ObjectId, ref: "Collection", required: true, index: true },
    workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, default: "Monitor" },
    cronExpression: { type: String, required: true },
    timezone: { type: String, default: "UTC" },
    environmentId: { type: Types.ObjectId, ref: "Environment", default: null },
    notifyOn: { type: String, enum: ["always", "failure"], default: "failure" },
    failureThreshold: { type: Number, default: 1 },
    retryOnFailure: { attempts: Number, delayMs: Number },
    channels: [{ type: { type: String }, target: String }],
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Monitor = model("Monitor", monitorSchema);

const monitorRunSchema = new Schema(
  {
    monitorId: { type: Types.ObjectId, ref: "Monitor", required: true, index: true },
    runId: { type: Types.ObjectId, ref: "Run", default: null },
    status: { type: String, enum: ["passed", "failed"], required: true },
    summary: Schema.Types.Mixed,
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false },
);

export const MonitorRun = model("MonitorRun", monitorRunSchema);
