import { Schema, model, Types } from "mongoose";

const envVariableSchema = new Schema(
  {
    key: { type: String, required: true },
    value: { type: String, default: "" },
    isSecret: { type: Boolean, default: false },
    description: { type: String, default: null },
  },
  { _id: false },
);

const environmentSchema = new Schema(
  {
    workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
    name: { type: String, required: true, trim: true },
    variables: { type: [envVariableSchema], default: [] },
    isGlobalScope: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

environmentSchema.index({ workspaceId: 1, isGlobalScope: 1 }, { unique: true, partialFilterExpression: { isGlobalScope: true } });

export type EnvironmentDocument = {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  name: string;
  variables: { key: string; value: string; isSecret: boolean; description?: string }[];
  isGlobalScope: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export const Environment = model<EnvironmentDocument>("Environment", environmentSchema);
