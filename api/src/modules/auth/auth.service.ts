import bcrypt from "bcrypt";
import type { Request } from "express";
import { Types } from "mongoose";
import { randomToken, sha256 } from "../../common/crypto.js";
import { AppError } from "../../common/errors.js";
import { signAccessToken } from "../../common/jwt.js";
import { config } from "../../config/index.js";
import { logger } from "../../db/logger.js";
import { EmailVerificationToken } from "../../models/EmailVerificationToken.js";
import { PasswordResetToken } from "../../models/PasswordResetToken.js";
import { RefreshToken } from "../../models/RefreshToken.js";
import { User } from "../../models/User.js";
import { createPersonalWorkspace } from "../workspaces/workspace.service.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

const BCRYPT_ROUNDS = 12;

function deviceInfo(req: Request) {
  return {
    userAgent: req.header("user-agent") ?? "",
    ip: req.ip ?? req.socket.remoteAddress ?? "",
  };
}

function refreshExpiryDate() {
  const date = new Date();
  date.setDate(date.getDate() + config.JWT_REFRESH_EXPIRES_DAYS);
  return date;
}

async function issueTokenPair(userId: string, req: Request) {
  const accessToken = signAccessToken(userId);
  const refreshToken = randomToken(48);
  await RefreshToken.create({
    userId: new Types.ObjectId(userId),
    tokenHash: sha256(refreshToken),
    deviceInfo: deviceInfo(req),
    expiresAt: refreshExpiryDate(),
    revoked: false,
  });
  return { accessToken, refreshToken };
}

async function sendVerificationEmail(userId: string, email: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await EmailVerificationToken.create({
    userId: new Types.ObjectId(userId),
    tokenHash: sha256(token),
    expiresAt,
  });
  const verifyUrl = `${config.APP_URL}/api/v1/auth/verify?token=${encodeURIComponent(token)}`;
  logger.info({ email, verifyUrl }, "Email verification link (dev stub)");
}

export async function registerUser(input: RegisterInput, req: Request) {
  const email = input.email.toLowerCase().trim();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError("CONFLICT", "An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({
    email,
    passwordHash,
    name: input.name.trim(),
    emailVerified: false,
  });

  await createPersonalWorkspace(user._id.toString(), user.name);

  await sendVerificationEmail(user._id.toString(), email);

  return {
    userId: user._id.toString(),
    email: user.email,
    emailVerified: user.emailVerified,
    message: "Registration received. Check your email to verify your account.",
  };
}

export async function verifyEmail(token: string) {
  const tokenHash = sha256(token);
  const record = await EmailVerificationToken.findOne({ tokenHash, used: false });
  if (!record || record.expiresAt < new Date()) {
    throw new AppError("VALIDATION_ERROR", "Invalid or expired verification token", 400);
  }

  await User.updateOne({ _id: record.userId }, { emailVerified: true });
  record.used = true;
  await record.save();

  return { verified: true };
}

export async function loginUser(input: LoginInput, req: Request) {
  const email = input.email.toLowerCase().trim();
  const user = await User.findOne({ email });
  if (!user?.passwordHash) {
    throw new AppError("UNAUTHENTICATED", "Invalid email or password", 401);
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError("UNAUTHENTICATED", "Invalid email or password", 401);
  }

  if (!user.emailVerified) {
    throw new AppError("FORBIDDEN", "Email address is not verified", 403);
  }

  const tokens = await issueTokenPair(user._id.toString(), req);
  return {
    user: { id: user._id.toString(), email: user.email, name: user.name },
    ...tokens,
  };
}

export async function refreshSession(refreshToken: string, req: Request) {
  const tokenHash = sha256(refreshToken);
  const session = await RefreshToken.findOne({ tokenHash });

  if (!session) {
    throw new AppError("UNAUTHENTICATED", "Invalid refresh token", 401);
  }

  if (session.revoked) {
    await RefreshToken.updateMany({ userId: session.userId }, { revoked: true });
    throw new AppError("UNAUTHENTICATED", "Refresh token reuse detected. All sessions revoked.", 401);
  }

  if (session.expiresAt < new Date()) {
    session.revoked = true;
    await session.save();
    throw new AppError("UNAUTHENTICATED", "Refresh token expired", 401);
  }

  session.revoked = true;
  session.lastUsedAt = new Date();
  await session.save();

  const accessToken = signAccessToken(session.userId.toString());
  const newRefreshToken = randomToken(48);
  await RefreshToken.create({
    userId: session.userId,
    tokenHash: sha256(newRefreshToken),
    deviceInfo: deviceInfo(req),
    expiresAt: refreshExpiryDate(),
    revoked: false,
  });

  return { accessToken, refreshToken: newRefreshToken };
}

export async function logoutUser(refreshToken: string) {
  const tokenHash = sha256(refreshToken);
  await RefreshToken.updateOne({ tokenHash }, { revoked: true });
  return { loggedOut: true };
}

export async function forgotPassword(emailInput: string) {
  const email = emailInput.toLowerCase().trim();
  const user = await User.findOne({ email });
  if (user) {
    const token = randomToken(32);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: sha256(token),
      expiresAt,
    });
    const resetUrl = `${config.APP_URL}/api/v1/auth/reset-password?token=${encodeURIComponent(token)}`;
    logger.info({ email, resetUrl }, "Password reset link (dev stub)");
  }
  return { message: "If an account exists, a reset link has been sent." };
}

export async function resetPassword(token: string, newPassword: string) {
  const tokenHash = sha256(token);
  const record = await PasswordResetToken.findOne({ tokenHash, used: false });
  if (!record || record.expiresAt < new Date()) {
    throw new AppError("VALIDATION_ERROR", "Invalid or expired reset token", 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await User.updateOne({ _id: record.userId }, { passwordHash });
  record.used = true;
  await record.save();
  await PasswordResetToken.updateMany(
    { userId: record.userId, _id: { $ne: record._id }, used: false },
    { used: true },
  );
  await RefreshToken.updateMany({ userId: record.userId }, { revoked: true });

  return { reset: true };
}

export async function listSessions(userId: string) {
  const sessions = await RefreshToken.find({
    userId: new Types.ObjectId(userId),
    revoked: false,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .lean();

  return sessions.map((s) => ({
    id: s._id.toString(),
    deviceInfo: s.deviceInfo,
    createdAt: s.createdAt,
    lastUsedAt: s.lastUsedAt,
    expiresAt: s.expiresAt,
  }));
}

export async function revokeSession(userId: string, sessionId: string) {
  const result = await RefreshToken.updateOne(
    { _id: new Types.ObjectId(sessionId), userId: new Types.ObjectId(userId), revoked: false },
    { revoked: true },
  );
  if (result.matchedCount === 0) {
    throw new AppError("NOT_FOUND", "Session not found", 404);
  }
  return { revoked: true };
}

export async function revokeAllSessions(userId: string) {
  await RefreshToken.updateMany({ userId: new Types.ObjectId(userId), revoked: false }, { revoked: true });
  return { revokedAll: true };
}
