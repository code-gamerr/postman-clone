import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { validationError } from "../errors.js";

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        issue: issue.message,
      }));
      return next(validationError("Request validation failed", details));
    }
    req.body = parsed.data;
    return next();
  };
}
