import { Schema, model, Types } from "mongoose";

const passwordResetSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: true },
    used: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const PasswordResetToken = model("PasswordResetToken", passwordResetSchema);
