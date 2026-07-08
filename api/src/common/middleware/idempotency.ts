import type { Request, Response, NextFunction } from "express";
import { getRedis } from "../../db/redis.js";

const TTL_SECONDS = 24 * 60 * 60;
const LOCK_TTL_SECONDS = 300;
const POLL_INTERVAL_MS = 500;
const MAX_POLLS = 60;

export function idempotencyMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.method !== "POST") return next();
  const key = req.header("idempotency-key");
  if (!key) return next();

  const redis = getRedis();
  const cacheKey = `idempotency:${key}`;
  const lockKey = `idempotency:lock:${key}`;

  void (async () => {
    const cached = await redis.get(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as { status: number; body: unknown };
      res.status(parsed.status).json(parsed.body);
      return;
    }

    const acquired = await redis.set(lockKey, "1", "EX", LOCK_TTL_SECONDS, "NX");
    if (!acquired) {
      for (let i = 0; i < MAX_POLLS; i++) {
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
        const result = await redis.get(cacheKey);
        if (result) {
          const parsed = JSON.parse(result) as { status: number; body: unknown };
          res.status(parsed.status).json(parsed.body);
          return;
        }
        const stillLocked = await redis.exists(lockKey);
        if (!stillLocked) break;
      }
      res.status(409).json({
        data: null,
        meta: null,
        error: { code: "CONFLICT", message: "Request with this Idempotency-Key is still in progress" },
      });
      return;
    }

    const releaseLock = () => void redis.del(lockKey);
    res.on("finish", releaseLock);
    res.on("close", releaseLock);

    const originalJson = res.json.bind(res);
    res.json = (body: unknown) => {
      void redis.setex(cacheKey, TTL_SECONDS, JSON.stringify({ status: res.statusCode, body }));
      return originalJson(body);
    };

    next();
  })().catch(() => next());
}
