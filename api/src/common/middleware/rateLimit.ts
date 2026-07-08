import type { Request, Response, NextFunction } from "express";
import { RateLimiterRedis } from "rate-limiter-flexible";
import { getRedis } from "../../db/redis.js";
import { config } from "../../config/index.js";
import { AppError } from "../errors.js";
import { rateLimitRejections } from "../../routes/metrics.js";

let apiLimiter: RateLimiterRedis | null = null;
let executeLimiter: RateLimiterRedis | null = null;

function getApiLimiter() {
  if (!apiLimiter) {
    apiLimiter = new RateLimiterRedis({
      storeClient: getRedis(),
      keyPrefix: "rl:api",
      points: config.RATE_LIMIT_API_PER_MIN,
      duration: 60,
    });
  }
  return apiLimiter;
}

function getExecuteLimiter() {
  if (!executeLimiter) {
    executeLimiter = new RateLimiterRedis({
      storeClient: getRedis(),
      keyPrefix: "rl:execute",
      points: config.RATE_LIMIT_EXECUTE_PER_MIN,
      duration: 60,
    });
  }
  return executeLimiter;
}

export async function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  const key = req.user?.id ?? req.ip ?? "anon";
  const limiter = req.path.includes("/execute") ? getExecuteLimiter() : getApiLimiter();
  try {
    const result = await limiter.consume(key);
    res.setHeader("X-RateLimit-Limit", String(limiter.points));
    res.setHeader("X-RateLimit-Remaining", String(result.remainingPoints));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(result.msBeforeNext / 1000)));
    return next();
  } catch {
    rateLimitRejections.inc();
    return next(new AppError("RATE_LIMITED", "Rate limit exceeded", 429));
  }
}
