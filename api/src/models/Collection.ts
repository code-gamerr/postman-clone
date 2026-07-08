import { Schema, model, Types } from "mongoose";

const variableSchema = new Schema(
  {
    key: { type: String, required: true },
    value: { type: String, default: "" },
    isSecret: { type: Boolean, default: false },
    description: { type: String, default: null },
  },
  { _id: false },
);

const collectionSchema = new Schema(
  {
    workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    variables: { type: [variableSchema], default: [] },
    authConfig: { type: Schema.Types.Mixed, default: { type: "noauth" } },
    preRequestScript: { type: String, default: null },
    testScript: { type: String, default: null },
    order: { type: Number, default: () => Date.now() },
    createdBy: { type: Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

collectionSchema.index({ workspaceId: 1, name: "text", description: "text" });

export type CollectionDocument = {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  name: string;
  description: string;
  variables: { key: string; value: string; isSecret: boolean; description?: string }[];
  authConfig: Record<string, unknown>;
  preRequestScript: string | null;
  testScript: string | null;
  order: number;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Collection = model<CollectionDocument>("Collection", collectionSchema);
