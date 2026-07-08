import { Schema, model, Types } from "mongoose";

const folderSchema = new Schema(
  {
    collectionId: { type: Types.ObjectId, ref: "Collection", required: true, index: true },
    parentFolderId: { type: Types.ObjectId, ref: "Folder", default: null, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    authConfig: { type: Schema.Types.Mixed, default: null },
    preRequestScript: { type: String, default: null },
    testScript: { type: String, default: null },
    order: { type: Number, default: () => Date.now() },
  },
  { timestamps: true },
);

export type FolderDocument = {
  _id: Types.ObjectId;
  collectionId: Types.ObjectId;
  parentFolderId: Types.ObjectId | null;
  name: string;
  description: string;
  authConfig: Record<string, unknown> | null;
  preRequestScript: string | null;
  testScript: string | null;
  order: number;
  createdAt: Date;
  updatedAt: Date;
};

export const Folder = model<FolderDocument>("Folder", folderSchema);
