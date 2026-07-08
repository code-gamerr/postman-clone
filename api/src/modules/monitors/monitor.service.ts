import { Types } from "mongoose";
import { AppError } from "../../common/errors.js";
import { logger } from "../../db/logger.js";
import { monitorQueue, runQueue } from "../../queue/queues.js";
import { Monitor, MonitorRun } from "../../models/Monitor.js";
import { Run } from "../../models/Run.js";
import { Notification } from "../../models/Collaboration.js";
import { runCollectionJob } from "../../execution/pipeline.js";

export async function createMonitor(
  collectionId: string,
  workspaceId: string,
  input: {
    name?: string;
    cronExpression: string;
    timezone?: string;
    environmentId?: string;
    notifyOn?: string;
    failureThreshold?: number;
    channels?: { type: string; target: string }[];
  },
) {
  const monitor = await Monitor.create({
    collectionId: new Types.ObjectId(collectionId),
    workspaceId: new Types.ObjectId(workspaceId),
    name: input.name ?? "Monitor",
    cronExpression: input.cronExpression,
    timezone: input.timezone ?? "UTC",
    environmentId: input.environmentId ? new Types.ObjectId(input.environmentId) : null,
    notifyOn: input.notifyOn ?? "failure",
    failureThreshold: input.failureThreshold ?? 1,
    channels: input.channels ?? [],
  });

  await monitorQueue.add(
    `monitor-${monitor._id}`,
    { monitorId: monitor._id.toString() },
    {
      repeat: { pattern: input.cronExpression, tz: input.timezone ?? "UTC" },
      jobId: `monitor-${monitor._id}`,
    },
  );

  return { id: monitor._id.toString(), cronExpression: monitor.cronExpression };
}

export async function getMonitor(id: string) {
  const monitor = await Monitor.findById(id).lean();
  if (!monitor) throw new AppError("NOT_FOUND", "Monitor not found", 404);
  return monitor;
}

export async function listMonitorRuns(monitorId: string) {
  return MonitorRun.find({ monitorId: new Types.ObjectId(monitorId) }).sort({ createdAt: -1 }).limit(50).lean();
}

export async function fireMonitor(monitorId: string) {
  const monitor = await Monitor.findById(monitorId).lean();
  if (!monitor?.enabled) return;

  const run = await Run.create({
    collectionId: monitor.collectionId,
    workspaceId: monitor.workspaceId,
    triggeredBy: "monitor",
    status: "queued",
    config: { monitorId, environmentId: monitor.environmentId?.toString() },
  });

  const jobData = {
    runId: run._id.toString(),
    collectionId: monitor.collectionId.toString(),
    userId: monitor.workspaceId.toString(),
    workspaceId: monitor.workspaceId.toString(),
    environmentId: monitor.environmentId?.toString(),
    iterationCount: 1,
    delayMs: 0,
    stopOnFailure: true,
  };

  await runQueue.add("monitor-run", jobData, { jobId: run._id.toString() });
  await runCollectionJob(jobData);

  const completed = await Run.findById(run._id).lean();
  const failed = completed?.status === "failed" || (completed?.report as { summary?: { failed?: number } })?.summary?.failed;

  const monitorRun = await MonitorRun.create({
    monitorId: monitor._id,
    runId: run._id,
    status: failed ? "failed" : "passed",
    summary: completed?.report ?? {},
  });

  if ((monitor.notifyOn === "always" || (monitor.notifyOn === "failure" && failed)) && monitor.channels?.length) {
    for (const channel of monitor.channels) {
      logger.info({ channel, monitorId }, "Monitor notification (dev stub)");
    }
    await Notification.create({
      userId: monitor.workspaceId,
      type: failed ? "monitor_failed" : "monitor_passed",
      payload: { monitorId, runId: run._id },
      read: false,
    });
  }

  return monitorRun;
}
