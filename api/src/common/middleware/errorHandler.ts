import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors.js";
import type { ApiFailure } from "../envelope.js";

export function correlationIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header("x-request-id");
  const requestId = incoming && incoming.trim().length > 0 ? incoming : randomUUID();
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    const body: ApiFailure = {
      data: null,
      meta: null,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    if (err.code === "RATE_LIMITED") {
      res.setHeader("Retry-After", "60");
    }
    return res.status(err.status).json(body);
  }

  const body: ApiFailure = {
    data: null,
    meta: null,
    error: {
      code: "INTERNAL",
      message: "Internal server error",
    },
  };
  return res.status(500).json(body);
}
