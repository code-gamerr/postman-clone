import { Router } from "express";
import { sendSuccess } from "../../common/envelope.js";
import { AppError } from "../../common/errors.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { validateBody } from "../../common/middleware/validate.js";
import {
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth.schemas.js";
import {
  forgotPassword,
  listSessions,
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
  resetPassword,
  revokeAllSessions,
  revokeSession,
  verifyEmail,
} from "./auth.service.js";
import { createApiKey, listApiKeys, revokeApiKey } from "./api-key.service.js";
import { z } from "zod";

const apiKeySchema = z.object({
  name: z.string().min(1).max(120),
  workspaceId: z.string().optional(),
});

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), async (req, res, next) => {
  try {
    const data = await registerUser(req.body, req);
    return sendSuccess(res, data, 202);
  } catch (err) {
    return next(err);
  }
});

authRouter.get("/verify", async (req, res, next) => {
  try {
    const token = typeof req.query.token === "string" ? req.query.token : "";
    const data = await verifyEmail(token);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const data = await loginUser(req.body, req);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.post("/refresh", validateBody(refreshSchema), async (req, res, next) => {
  try {
    const data = await refreshSession(req.body.refreshToken, req);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.post("/logout", validateBody(logoutSchema), async (req, res, next) => {
  try {
    const data = await logoutUser(req.body.refreshToken);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.post("/forgot-password", validateBody(forgotPasswordSchema), async (req, res, next) => {
  try {
    const data = await forgotPassword(req.body.email);
    return sendSuccess(res, data, 202);
  } catch (err) {
    return next(err);
  }
});

authRouter.post("/reset-password", validateBody(resetPasswordSchema), async (req, res, next) => {
  try {
    const data = await resetPassword(req.body.token, req.body.newPassword);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.get("/sessions", authenticate, async (req, res, next) => {
  try {
    const data = await listSessions(req.user!.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.delete("/sessions/:id", authenticate, async (req, res, next) => {
  try {
    const sessionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!sessionId) {
      return next(new AppError("VALIDATION_ERROR", "Session id is required", 400));
    }
    const data = await revokeSession(req.user!.id, sessionId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.delete("/sessions", authenticate, async (req, res, next) => {
  try {
    const data = await revokeAllSessions(req.user!.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.get("/api-keys", authenticate, async (req, res, next) => {
  try {
    const data = await listApiKeys(req.user!.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

authRouter.post("/api-keys", authenticate, validateBody(apiKeySchema), async (req, res, next) => {
  try {
    const data = await createApiKey(req.user!.id, req.body.name, req.body.workspaceId);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

authRouter.delete("/api-keys/:id", authenticate, async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const data = await revokeApiKey(req.user!.id, id!);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});
