import { Queue, Worker, type Job } from "bullmq";
import { config } from "../config/index.js";

export const EXECUTION_QUEUE = "execution";
export const RUN_QUEUE = "collection-run";
export const WEBHOOK_QUEUE = "webhook-delivery";
export const MONITOR_QUEUE = "monitor-schedule";

const connection = { url: config.REDIS_URL };

export const executionQueue = new Queue(EXECUTION_QUEUE, { connection });
export const runQueue = new Queue(RUN_QUEUE, { connection });
export const webhookQueue = new Queue(WEBHOOK_QUEUE, { connection });
export const monitorQueue = new Queue(MONITOR_QUEUE, { connection });

export function createWorker(name: string, processor: (job: Job) => Promise<unknown>) {
  return new Worker(name, processor, { connection });
}

export async function waitForJobResult<T>(
  queue: Queue,
  jobId: string,
  timeoutMs: number,
): Promise<T | null> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const job = await queue.getJob(jobId);
    if (!job) return null;
    const state = await job.getState();
    if (state === "completed") return job.returnvalue as T;
    if (state === "failed") throw new Error(String(job.failedReason));
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
}
