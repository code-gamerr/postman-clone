import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcrypt";
import { AppError } from "../../common/errors.js";
import { EmailVerificationToken } from "../../models/EmailVerificationToken.js";
import { PasswordResetToken } from "../../models/PasswordResetToken.js";
import { RefreshToken } from "../../models/RefreshToken.js";
import { User } from "../../models/User.js";
import {
  forgotPassword,
  loginUser,
  refreshSession,
  registerUser,
  resetPassword,
  revokeAllSessions,
  verifyEmail,
} from "../../modules/auth/auth.service.js";
import { registerSchema } from "../../modules/auth/auth.schemas.js";
import { loginVerifiedUser, registerVerifiedUser } from "../helpers/auth.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/mongo.js";
import { mockRequest } from "../helpers/mock-request.js";
import { randomToken, sha256 } from "../../common/crypto.js";

describe("POST /auth/register", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("creates an unverified user and sends a verification email", async () => {
    const data = await registerUser(
      { email: "new@example.com", password: "password123", name: "New User" },
      mockRequest(),
    );
    expect(data.emailVerified).toBe(false);
    const user = await User.findById(data.userId).lean();
    expect(user?.emailVerified).toBe(false);
    const token = await EmailVerificationToken.findOne({ userId: data.userId });
    expect(token).toBeTruthy();
  });

  it("rejects a duplicate email regardless of case", async () => {
    await registerUser({ email: "User@Test.com", password: "password123", name: "A" }, mockRequest());
    await expect(
      registerUser({ email: "user@test.com", password: "password123", name: "B" }, mockRequest()),
    ).rejects.toMatchObject({ code: "CONFLICT", status: 409 });
  });

  it("rejects a NoSQL-operator-injection payload in the email field", () => {
    const parsed = registerSchema.safeParse({ email: { $gt: "" }, password: "password123", name: "X" });
    expect(parsed.success).toBe(false);
  });

  it("hashes the password, never stores or returns it in plaintext", async () => {
    const data = await registerUser(
      { email: "hash@example.com", password: "password123", name: "Hash Test" },
      mockRequest(),
    );
    const user = await User.findById(data.userId).lean();
    expect(user?.passwordHash).toBeTruthy();
    expect(user?.passwordHash).not.toBe("password123");
    expect(await bcrypt.compare("password123", user!.passwordHash!)).toBe(true);
    expect(JSON.stringify(data)).not.toContain("password123");
  });

  it("rejects registration with a password below the minimum length/complexity policy", () => {
    const parsed = registerSchema.safeParse({ email: "a@b.com", password: "short", name: "X" });
    expect(parsed.success).toBe(false);
  });
});

describe("GET /auth/verify", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("marks the user verified given a valid token", async () => {
    const registered = await registerUser(
      { email: "verify@example.com", password: "password123", name: "Verify" },
      mockRequest(),
    );
    const raw = randomToken(32);
    await EmailVerificationToken.create({
      userId: registered.userId,
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() + 60_000),
      used: false,
    });
    await verifyEmail(raw);
    const user = await User.findById(registered.userId).lean();
    expect(user?.emailVerified).toBe(true);
  });

  it("rejects an expired verification token", async () => {
    const registered = await registerUser(
      { email: "expired@example.com", password: "password123", name: "Expired" },
      mockRequest(),
    );
    const raw = randomToken(32);
    await EmailVerificationToken.create({
      userId: registered.userId,
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() - 1000),
      used: false,
    });
    await expect(verifyEmail(raw)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("rejects a token that has already been used", async () => {
    const registered = await registerUser(
      { email: "used@example.com", password: "password123", name: "Used" },
      mockRequest(),
    );
    const raw = randomToken(32);
    await EmailVerificationToken.create({
      userId: registered.userId,
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() + 60_000),
      used: true,
    });
    await expect(verifyEmail(raw)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("POST /auth/login", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("issues an access token and refresh token on valid credentials", async () => {
    await registerVerifiedUser("login@example.com", "password123");
    const session = await loginVerifiedUser("login@example.com", "password123");
    expect(session.accessToken).toBeTruthy();
    expect(session.refreshToken).toBeTruthy();
  });

  it("rejects login for an unverified account with a specific, non-leaky error", async () => {
    await registerUser({ email: "unverified@example.com", password: "password123", name: "U" }, mockRequest());
    await expect(loginUser({ email: "unverified@example.com", password: "password123" }, mockRequest())).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "Email address is not verified",
    });
  });

  it('returns the same generic error for "no such user" and "wrong password"', async () => {
    await registerVerifiedUser("same@example.com", "password123");
    let noUser: AppError | undefined;
    let wrongPass: AppError | undefined;
    try {
      await loginUser({ email: "missing@example.com", password: "password123" }, mockRequest());
    } catch (e) {
      noUser = e as AppError;
    }
    try {
      await loginUser({ email: "same@example.com", password: "wrongpass1" }, mockRequest());
    } catch (e) {
      wrongPass = e as AppError;
    }
    expect(noUser?.code).toBe("UNAUTHENTICATED");
    expect(wrongPass?.code).toBe("UNAUTHENTICATED");
    expect(noUser?.message).toBe(wrongPass?.message);
  });
});

describe("POST /auth/refresh", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("rotates the refresh token and invalidates the previous one", async () => {
    await registerVerifiedUser("refresh@example.com", "password123");
    const login = await loginVerifiedUser("refresh@example.com", "password123");
    const rotated = await refreshSession(login.refreshToken, mockRequest());
    expect(rotated.refreshToken).not.toBe(login.refreshToken);
    expect(rotated.accessToken).toBeTruthy();
  });

  it("rejects an already-used (rotated) refresh token", async () => {
    await registerVerifiedUser("reuse@example.com", "password123");
    const login = await loginVerifiedUser("reuse@example.com", "password123");
    await refreshSession(login.refreshToken, mockRequest());
    await expect(refreshSession(login.refreshToken, mockRequest())).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
  });

  it("revokes ALL sessions for the user when a reused refresh token is detected", async () => {
    await registerVerifiedUser("revoke@example.com", "password123");
    const login = await loginVerifiedUser("revoke@example.com", "password123");
    const second = await refreshSession(login.refreshToken, mockRequest());
    await expect(refreshSession(login.refreshToken, mockRequest())).rejects.toMatchObject({
      message: expect.stringContaining("reuse"),
    });
    await expect(refreshSession(second.refreshToken, mockRequest())).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    const active = await RefreshToken.countDocuments({ revoked: false });
    expect(active).toBe(0);
  });

  it("rejects a refresh token past its expiry", async () => {
    await registerVerifiedUser("expired-refresh@example.com", "password123");
    const login = await loginVerifiedUser("expired-refresh@example.com", "password123");
    await RefreshToken.updateOne({ tokenHash: sha256(login.refreshToken) }, { expiresAt: new Date(Date.now() - 1000) });
    await expect(refreshSession(login.refreshToken, mockRequest())).rejects.toMatchObject({
      message: expect.stringContaining("expired"),
    });
  });

  it("rejects a syntactically valid but unknown refresh token", async () => {
    await expect(refreshSession(randomToken(48), mockRequest())).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      message: "Invalid refresh token",
    });
  });
});

describe("POST /auth/forgot-password", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("returns 202 whether or not the email exists (no account-enumeration leak)", async () => {
    const existing = await forgotPassword("exists@example.com");
    const missing = await forgotPassword("nobody@example.com");
    expect(existing.message).toBe(missing.message);
  });

  it("only sends the reset email when the account actually exists", async () => {
    await registerVerifiedUser("reset@example.com", "password123");
    await forgotPassword("reset@example.com");
    const tokens = await PasswordResetToken.countDocuments({});
    expect(tokens).toBe(1);
    await forgotPassword("nobody@example.com");
    expect(await PasswordResetToken.countDocuments({})).toBe(1);
  });
});

describe("POST /auth/reset-password", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("accepts a valid, unexpired token and updates the password", async () => {
    const { userId } = await registerVerifiedUser("rp@example.com", "password123");
    const raw = randomToken(32);
    await PasswordResetToken.create({
      userId,
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() + 60_000),
      used: false,
    });
    await resetPassword(raw, "newpassword1");
    await expect(loginVerifiedUser("rp@example.com", "password123")).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    const login = await loginVerifiedUser("rp@example.com", "newpassword1");
    expect(login.accessToken).toBeTruthy();
  });

  it("rejects a reused reset token", async () => {
    const { userId } = await registerVerifiedUser("reuse-rp@example.com", "password123");
    const raw = randomToken(32);
    await PasswordResetToken.create({
      userId,
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() + 60_000),
      used: true,
    });
    await expect(resetPassword(raw, "newpassword1")).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("invalidates any other outstanding reset tokens for the same user after a successful reset", async () => {
    const { userId } = await registerVerifiedUser("multi-rp@example.com", "password123");
    const raw1 = randomToken(32);
    const raw2 = randomToken(32);
    await PasswordResetToken.create({
      userId,
      tokenHash: sha256(raw1),
      expiresAt: new Date(Date.now() + 60_000),
      used: false,
    });
    await PasswordResetToken.create({
      userId,
      tokenHash: sha256(raw2),
      expiresAt: new Date(Date.now() + 60_000),
      used: false,
    });
    await resetPassword(raw1, "newpassword1");
    const other = await PasswordResetToken.findOne({ tokenHash: sha256(raw2) }).lean();
    expect(other?.used).toBe(true);
  });

  it("invalidates all existing sessions/refresh tokens after a password reset", async () => {
    const { userId } = await registerVerifiedUser("sessions@example.com", "password123");
    const login = await loginVerifiedUser("sessions@example.com", "password123");
    const raw = randomToken(32);
    await PasswordResetToken.create({
      userId,
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() + 60_000),
      used: false,
    });
    await resetPassword(raw, "newpassword1");
    await expect(refreshSession(login.refreshToken, mockRequest())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });
});

describe("Session management", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("revoking all sessions invalidates every outstanding refresh token", async () => {
    const { userId } = await registerVerifiedUser("all-sessions@example.com", "password123");
    const login = await loginVerifiedUser("all-sessions@example.com", "password123");
    await revokeAllSessions(userId);
    await expect(refreshSession(login.refreshToken, mockRequest())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });
});
