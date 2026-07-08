import { EmailVerificationToken } from "../../models/EmailVerificationToken.js";
import { User } from "../../models/User.js";
import { randomToken, sha256 } from "../../common/crypto.js";
import type { Request } from "express";
import { mockRequest } from "./mock-request.js";
import { registerUser, loginUser } from "../../modules/auth/auth.service.js";

export async function registerVerifiedUser(
  email: string,
  password: string,
  name = "Test User",
  req: Request = mockRequest(),
) {
  const registered = await registerUser({ email, password, name }, req);
  const token = randomToken(32);
  await EmailVerificationToken.create({
    userId: registered.userId,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + 60_000),
    used: false,
  });
  await User.updateOne({ _id: registered.userId }, { emailVerified: true });
  return { ...registered, req };
}

export async function loginVerifiedUser(email: string, password: string, req: Request = mockRequest()) {
  return loginUser({ email, password }, req);
}
