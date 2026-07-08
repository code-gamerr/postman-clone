import { Router } from "express";
import { sendSuccess } from "../common/envelope.js";
import { mongoHealth } from "../db/mongo.js";
import { redisHealth } from "../db/redis.js";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  const [mongo, redis] = await Promise.all([Promise.resolve(mongoHealth()), redisHealth()]);
  const ok = mongo.status === "up" && redis.status === "up";
  return sendSuccess(
    res,
    {
      status: ok ? "ok" : "degraded",
      checks: { mongo, redis },
      timestamp: new Date().toISOString(),
    },
    ok ? 200 : 503,
  );
});

healthRouter.get("/ready", async (_req, res) => {
  const [mongo, redis] = await Promise.all([Promise.resolve(mongoHealth()), redisHealth()]);
  const ready = mongo.status === "up" && redis.status === "up";
  return sendSuccess(res, { ready }, ready ? 200 : 503);
});
