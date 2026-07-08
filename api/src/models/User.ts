import { Schema, model } from "mongoose";

const oauthProviderSchema = new Schema(
  {
    provider: { type: String, required: true },
    providerId: { type: String, required: true },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, default: null },
    name: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: null },
    emailVerified: { type: Boolean, default: false },
    oauthProviders: { type: [oauthProviderSchema], default: [] },
  },
  { timestamps: true },
);

export type UserDocument = {
  _id: Schema.Types.ObjectId;
  email: string;
  passwordHash: string | null;
  name: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  oauthProviders: { provider: string; providerId: string }[];
  createdAt: Date;
  updatedAt: Date;
};

export const User = model<UserDocument>("User", userSchema);
