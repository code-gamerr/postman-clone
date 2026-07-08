import { Schema, model, Types } from "mongoose";

const workspaceSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["personal", "team"], required: true, index: true },
    ownerId: { type: Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true },
);

export type WorkspaceDocument = {
  _id: Types.ObjectId;
  name: string;
  type: "personal" | "team";
  ownerId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Workspace = model<WorkspaceDocument>("Workspace", workspaceSchema);
