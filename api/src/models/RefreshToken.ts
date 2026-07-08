import { Schema, model, Types } from "mongoose";

const refreshTokenSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    deviceInfo: {
      userAgent: { type: String, default: "" },
      ip: { type: String, default: "" },
    },
    expiresAt: { type: Date, required: true, index: true },
    revoked: { type: Boolean, default: false, index: true },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type RefreshTokenDocument = {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  tokenHash: string;
  deviceInfo: { userAgent: string; ip: string };
  expiresAt: Date;
  revoked: boolean;
  lastUsedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export const RefreshToken = model<RefreshTokenDocument>("RefreshToken", refreshTokenSchema);
