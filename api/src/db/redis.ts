import { Redis } from "ioredis";
import { config } from "../config/index.js";
import { logger } from "./logger.js";

let redis: Redis | null = null;

export function getRedis() {
  if (!redis) {
    redis = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
    });
    redis.on("error", (err: Error) => logger.error({ err }, "Redis error"));
  }
  return redis;
}

export async function connectRedis() {
  const client = getRedis();
  await client.ping();
  logger.info("Redis connected");
}

export async function disconnectRedis() {
  if (redis) {
    await redis.quit();
    redis = null;
    logger.info("Redis disconnected");
  }
}

export async function redisHealth() {
  try {
    const pong = await getRedis().ping();
    return { status: pong === "PONG" ? "up" : "down" };
  } catch {
    return { status: "down" };
  }
}
