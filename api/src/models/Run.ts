import { Schema, model, Types } from "mongoose";

const runSchema = new Schema(
  {
    collectionId: { type: Types.ObjectId, ref: "Collection", required: true, index: true },
    workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
    triggeredBy: { type: Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed"],
      default: "queued",
      index: true,
    },
    config: { type: Schema.Types.Mixed, default: {} },
    report: { type: Schema.Types.Mixed, default: null },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Run = model("Run", runSchema);
