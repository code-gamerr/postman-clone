import { Schema, model, Types } from "mongoose";

const kvSchema = new Schema(
  {
    key: { type: String, required: true },
    value: { type: String, default: "" },
    description: { type: String, default: null },
    enabled: { type: Boolean, default: true },
  },
  { _id: false },
);

const exampleSchema = new Schema(
  {
    name: { type: String, required: true },
    statusCode: { type: Number, required: true },
    headers: { type: Schema.Types.Mixed, default: {} },
    body: { type: Schema.Types.Mixed, default: null },
    matchConditions: { type: Schema.Types.Mixed, default: null },
  },
  { _id: false },
);

const requestSchema = new Schema(
  {
    collectionId: { type: Types.ObjectId, ref: "Collection", required: true, index: true },
    folderId: { type: Types.ObjectId, ref: "Folder", default: null, index: true },
    name: { type: String, required: true, trim: true },
    method: {
      type: String,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"],
      required: true,
    },
    url: { type: String, default: "" },
    params: { type: [kvSchema], default: [] },
    headers: { type: [kvSchema], default: [] },
    body: { type: Schema.Types.Mixed, default: { mode: "none" } },
    authConfig: { type: Schema.Types.Mixed, default: null },
    preRequestScript: { type: String, default: null },
    testScript: { type: String, default: null },
    examples: { type: [exampleSchema], default: [] },
    order: { type: Number, default: () => Date.now() },
  },
  { timestamps: true },
);

requestSchema.index({ name: "text", url: "text" });

export type RequestDocument = {
  _id: Types.ObjectId;
  collectionId: Types.ObjectId;
  folderId: Types.ObjectId | null;
  name: string;
  method: string;
  url: string;
  params: { key: string; value: string; description?: string; enabled: boolean }[];
  headers: { key: string; value: string; description?: string; enabled: boolean }[];
  body: Record<string, unknown>;
  authConfig: Record<string, unknown> | null;
  preRequestScript: string | null;
  testScript: string | null;
  examples: { name: string; statusCode: number; headers: Record<string, unknown>; body: unknown }[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
};

export const Request = model<RequestDocument>("Request", requestSchema);
