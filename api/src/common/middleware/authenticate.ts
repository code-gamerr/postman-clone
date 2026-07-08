import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors.js";
import { verifyAccessToken } from "../jwt.js";
import { resolveApiKeyUser } from "../../modules/auth/api-key.service.js";

export type AuthUser = {
  id: string;
  apiKeyWorkspaceId?: string | null;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header?.startsWith("Bearer ")) {
    return next(new AppError("UNAUTHENTICATED", "Missing or invalid authorization header", 401));
  }
  const token = header.slice("Bearer ".length).trim();

  if (token.startsWith("pk_live_")) {
    const resolved = await resolveApiKeyUser(token);
    if (!resolved) return next(new AppError("UNAUTHENTICATED", "Invalid API key", 401));
    req.user = { id: resolved.userId, apiKeyWorkspaceId: resolved.workspaceId };
    return next();
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub };
    return next();
  } catch {
    return next(new AppError("UNAUTHENTICATED", "Invalid or expired access token", 401));
  }
}
