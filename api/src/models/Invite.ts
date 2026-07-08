import { Schema, model, Types } from "mongoose";
import type { MembershipRole } from "./Membership.js";

const inviteSchema = new Schema(
  {
    workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ["admin", "editor", "viewer"], required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: true },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending", index: true },
    invitedBy: { type: Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

export type InviteDocument = {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  email: string;
  role: Exclude<MembershipRole, "owner">;
  tokenHash: string;
  expiresAt: Date;
  status: "pending" | "accepted" | "rejected";
  invitedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Invite = model<InviteDocument>("Invite", inviteSchema);
