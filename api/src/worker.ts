import { runExecution, runCollectionJob } from "./execution/pipeline.js";
import {
  EXECUTION_QUEUE,
  MONITOR_QUEUE,
  RUN_QUEUE,
  WEBHOOK_QUEUE,
  createWorker,
} from "./queue/queues.js";
import { deliverWebhook } from "./queue/webhook-delivery.js";
import { fireMonitor } from "./modules/monitors/monitor.service.js";
import { connectMongo, disconnectMongo } from "./db/mongo.js";
import { connectRedis, disconnectRedis } from "./db/redis.js";
import { logger } from "./db/logger.js";
import { config } from "./config/index.js";
import express from "express";
import type { Job } from "bullmq";

async function main() {
  await connectMongo();
  await connectRedis();

  const workers = [
    createWorker(EXECUTION_QUEUE, async (job: Job) => {
      logger.info({ jobId: job.id }, "Processing execution job");
      return runExecution(job.data);
    }),
    createWorker(RUN_QUEUE, async (job: Job) => {
      logger.info({ jobId: job.id }, "Processing collection run");
      await runCollectionJob(job.data);
      return { ok: true };
    }),
    createWorker(MONITOR_QUEUE, async (job: Job) => {
      logger.info({ jobId: job.id, monitorId: job.data.monitorId }, "Monitor tick");
      await fireMonitor(job.data.monitorId);
      return { ok: true };
    }),
    createWorker(WEBHOOK_QUEUE, async (job: Job) => deliverWebhook(job.data)),
  ];

  for (const worker of workers) {
    worker.on("failed", (job, err) => {
      logger.error({ jobId: job?.id, queue: worker.name, err }, "Worker job failed");
    });
  }

  const app = express();
  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "execution-worker",
      queues: [EXECUTION_QUEUE, RUN_QUEUE, MONITOR_QUEUE, WEBHOOK_QUEUE],
    });
  });

  const server = app.listen(config.WORKER_PORT, () => {
    logger.info({ port: config.WORKER_PORT }, "Execution worker listening");
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down execution worker");
    await Promise.all(workers.map((w) => w.close()));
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
  logger.fatal({ err }, "Failed to start execution worker");
  process.exit(1);
});
