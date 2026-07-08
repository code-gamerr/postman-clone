import { getRedis } from "../db/redis.js";
import { config } from "../config/index.js";
import { AppError } from "../common/errors.js";

const USER_KEY = (userId: string) => `exec:inflight:user:${userId}`;
const WS_KEY = (workspaceId: string) => `exec:inflight:ws:${workspaceId}`;

export async function acquireExecutionSlot(userId: string, workspaceId: string) {
  const redis = getRedis();
  const [userCount, wsCount] = await Promise.all([
    redis.incr(USER_KEY(userId)),
    redis.incr(WS_KEY(workspaceId)),
  ]);

  if (userCount === 1) await redis.expire(USER_KEY(userId), 3600);
  if (wsCount === 1) await redis.expire(WS_KEY(workspaceId), 3600);

  if (userCount > config.EXECUTION_MAX_CONCURRENT_PER_USER) {
    await releaseExecutionSlot(userId, workspaceId);
    throw new AppError("RATE_LIMITED", "Too many concurrent executions for user", 429);
  }
  if (wsCount > config.EXECUTION_MAX_CONCURRENT_PER_WORKSPACE) {
    await releaseExecutionSlot(userId, workspaceId);
    throw new AppError("RATE_LIMITED", "Too many concurrent executions for workspace", 429);
  }
}

export async function releaseExecutionSlot(userId: string, workspaceId: string) {
  const redis = getRedis();
  await Promise.all([redis.decr(USER_KEY(userId)), redis.decr(WS_KEY(workspaceId))]);
}
