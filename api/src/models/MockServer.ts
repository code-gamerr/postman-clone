import { Schema, model, Types } from "mongoose";

const mockServerSchema = new Schema(
  {
    collectionId: { type: Types.ObjectId, ref: "Collection", required: true, index: true },
    workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, default: "Mock Server" },
    basePath: { type: String, default: "/" },
    urlToken: { type: String, required: true, unique: true, index: true },
    isPublic: { type: Boolean, default: true },
    responseDelayMs: { type: Schema.Types.Mixed, default: 0 },
  },
  { timestamps: true },
);

export const MockServer = model("MockServer", mockServerSchema);

const mockCallLogSchema = new Schema(
  {
    mockServerId: { type: Types.ObjectId, ref: "MockServer", required: true, index: true },
    method: String,
    path: String,
    matchedRequestId: { type: Types.ObjectId, ref: "Request", default: null },
    statusCodeReturned: Number,
    headers: Schema.Types.Mixed,
    ip: String,
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false },
);

export const MockCallLog = model("MockCallLog", mockCallLogSchema);
