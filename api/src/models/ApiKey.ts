import { Schema, model, Types } from "mongoose";

const apiKeySchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    workspaceId: { type: Types.ObjectId, ref: "Workspace", default: null, index: true },
    name: { type: String, required: true, trim: true },
    keyHash: { type: String, required: true, unique: true },
    prefix: { type: String, required: true },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const ApiKey = model("ApiKey", apiKeySchema);
