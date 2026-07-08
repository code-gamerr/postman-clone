import { Schema, model, Types } from "mongoose";

const historySchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    workspaceId: { type: Types.ObjectId, ref: "Workspace", index: true },
    requestId: { type: Types.ObjectId, ref: "Request", default: null },
    requestSnapshot: { type: Schema.Types.Mixed, required: true },
    response: { type: Schema.Types.Mixed, required: true },
    tests: { type: [Schema.Types.Mixed], default: [] },
    ranAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true },
);

export const History = model("History", historySchema);
