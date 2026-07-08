import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { connectMongo, disconnectMongo } from "./db/mongo.js";
import { connectRedis, disconnectRedis } from "./db/redis.js";
import { logger } from "./db/logger.js";

async function main() {
  await connectMongo();
  await connectRedis();

  const app = createApp();
  const server = app.listen(config.PORT, () => {
    logger.info({ port: config.PORT }, "API gateway listening");
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down API gateway");
    server.close(async () => {
      await disconnectRedis();
      await disconnectMongo();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  logger.fatal({ err }, "Failed to start API gateway");
  process.exit(1);
});
