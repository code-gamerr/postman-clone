import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { AppError } from "../../common/errors.js";
import { cursorPaginate } from "../../common/pagination.js";
import { config } from "../../config/index.js";
import { runExecution } from "../../execution/pipeline.js";
import type { ExecutionJobData } from "../../execution/types.js";
import { History } from "../../models/History.js";
import { Membership } from "../../models/Membership.js";
import { Run } from "../../models/Run.js";
import { executionQueue, runQueue, waitForJobResult } from "../../queue/queues.js";
import { acquireExecutionSlot, releaseExecutionSlot } from "../../execution/concurrency.js";
import { resolveCollectionWorkspace } from "../../common/middleware/requireResource.js";
import type { executeSchema } from "./execute.schemas.js";
import type { z } from "zod";

type ExecuteInput = z.infer<typeof executeSchema>;

export async function executeRequest(userId: string, input: ExecuteInput) {
  const membership = await Membership.findOne({
    workspaceId: new Types.ObjectId(input.workspaceId),
    userId: new Types.ObjectId(userId),
  }).lean();
  if (!membership) throw new AppError("NOT_FOUND", "Workspace not found", 404);

  await acquireExecutionSlot(userId, input.workspaceId);
  try {
    const jobId = randomUUID();
    const jobData: ExecutionJobData = {
      jobId,
      userId,
      workspaceId: input.workspaceId,
      requestId: input.requestId,
      collectionId: input.collectionId,
      environmentId: input.environmentId,
      localVariables: input.localVariables,
      request: input.request
        ? {
            method: input.request.method,
            url: input.request.url,
            headers: input.request.headers ?? [],
            params: input.request.params ?? [],
            body: (input.request.body ?? { mode: "none" }) as Record<string, unknown>,
            authConfig: input.request.authConfig ?? null,
          }
        : undefined,
    };

    if (input.mode === "async") {
      await executionQueue.add("execute", jobData, { jobId });
      return { jobId, status: "queued" };
    }

    if (config.NODE_ENV === "development") {
      const result = await runExecution(jobData);
      return { jobId, status: "completed", ...result };
    }

    await executionQueue.add("execute", jobData, { jobId });
    const result = await waitForJobResult(executionQueue, jobId, config.EXECUTION_SYNC_WAIT_MS);
    if (!result) return { jobId, status: "queued" };
    return { jobId, status: "completed", ...(result as object) };
  } finally {
    await releaseExecutionSlot(userId, input.workspaceId);
  }
}

export async function listHistory(userId: string, limit: number, cursor?: string, requestId?: string) {
  const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
  if (requestId) filter.requestId = new Types.ObjectId(requestId);

  const { items, nextCursor, hasMore } = await cursorPaginate({
    model: History,
    filter,
    sortField: "ranAt",
    limit,
    cursor,
  });

  return {
    items: items.map((h) => ({
      id: String(h._id),
      requestId: h.requestId ? String(h.requestId) : null,
      requestSnapshot: h.requestSnapshot,
      response: h.response,
      tests: h.tests,
      ranAt: h.ranAt,
    })),
    pagination: { nextCursor, hasMore },
  };
}

export async function deleteHistory(userId: string, historyId: string) {
  const result = await History.deleteOne({
    _id: new Types.ObjectId(historyId),
    userId: new Types.ObjectId(userId),
  });
  if (result.deletedCount === 0) throw new AppError("NOT_FOUND", "History entry not found", 404);
  return { deleted: true };
}

export async function startCollectionRun(
  userId: string,
  collectionId: string,
  input: {
    environmentId?: string;
    iterationCount: number;
    delayMs: number;
    dataFile?: { format: string; rows: Record<string, string>[] };
    stopOnFailure: boolean;
    subset?: { folderIds?: string[]; requestIds?: string[] };
    mode: "sync" | "async";
  },
) {
  const resolved = await resolveCollectionWorkspace(collectionId);
  if (!resolved) throw new AppError("NOT_FOUND", "Collection not found", 404);

  const membership = await Membership.findOne({
    workspaceId: new Types.ObjectId(resolved.workspaceId),
    userId: new Types.ObjectId(userId),
  }).lean();
  if (!membership) throw new AppError("FORBIDDEN", "Insufficient permissions", 403);

  const run = await Run.create({
    collectionId: new Types.ObjectId(collectionId),
    workspaceId: new Types.ObjectId(resolved.workspaceId),
    triggeredBy: new Types.ObjectId(userId),
    status: "queued",
    config: input,
  });

  const jobData = {
    runId: run._id.toString(),
    collectionId,
    userId,
    workspaceId: resolved.workspaceId,
    environmentId: input.environmentId,
    iterationCount: input.iterationCount,
    delayMs: input.delayMs,
    dataFile: input.dataFile,
    stopOnFailure: input.stopOnFailure,
    subset: input.subset,
  };

  await runQueue.add("run", jobData, { jobId: run._id.toString() });

  if (input.mode === "sync") {
    const result = await waitForJobResult(runQueue, run._id.toString(), config.EXECUTION_SYNC_WAIT_MS * 10);
    const updated = await Run.findById(run._id).lean();
    return updated ?? { runId: run._id.toString(), status: "queued" };
  }

  return { runId: run._id.toString(), status: "queued" };
}

export async function getRun(runId: string, userId: string) {
  const run = await Run.findById(runId).lean();
  if (!run) throw new AppError("NOT_FOUND", "Run not found", 404);

  const membership = await Membership.findOne({
    workspaceId: run.workspaceId,
    userId: new Types.ObjectId(userId),
  }).lean();
  if (!membership) throw new AppError("NOT_FOUND", "Run not found", 404);

  return {
    runId: run._id.toString(),
    status: run.status,
    config: run.config,
    report: run.report,
    startedAt: run.startedAt,
    finishedAt: run.finishedAt,
  };
}

export async function listRuns(collectionId: string, userId: string) {
  const resolved = await resolveCollectionWorkspace(collectionId);
  if (!resolved) throw new AppError("NOT_FOUND", "Collection not found", 404);

  const membership = await Membership.findOne({
    workspaceId: new Types.ObjectId(resolved.workspaceId),
    userId: new Types.ObjectId(userId),
  }).lean();
  if (!membership) throw new AppError("NOT_FOUND", "Collection not found", 404);

  const runs = await Run.find({ collectionId: new Types.ObjectId(collectionId) })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return runs.map((r) => ({
    runId: r._id.toString(),
    status: r.status,
    startedAt: r.startedAt,
    finishedAt: r.finishedAt,
    summary: (r.report as { summary?: unknown } | null)?.summary ?? null,
  }));
}
