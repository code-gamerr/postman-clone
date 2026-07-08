import { Types } from "mongoose";
import { decryptAuthConfig, decryptVariables } from "../common/crypto.js";
import { Collection } from "../models/Collection.js";
import { Environment } from "../models/Environment.js";
import { Folder } from "../models/Folder.js";
import { History } from "../models/History.js";
import { Request } from "../models/Request.js";
import { Run } from "../models/Run.js";
import { runScript } from "../sandbox/pm-sandbox.js";
import { buildVariableMap, interpolateValue } from "../modules/variables/variable-resolver.js";
import { executeHttp } from "./http-client.js";
import type { ExecutionJobData, ExecutionRequest, ExecutionResult, RunJobData } from "./types.js";
import { logger } from "../db/logger.js";

export async function loadRequestDefinition(
  requestId: string,
  collectionId?: string,
): Promise<ExecutionRequest & { name: string; collectionId: string; scripts: { pre?: string; test?: string } }> {
  const request = await Request.findById(requestId).lean();
  if (!request) throw new Error("Request not found");
  if (collectionId && request.collectionId.toString() !== collectionId) {
    throw new Error("Request not in collection");
  }

  const collection = await Collection.findById(request.collectionId).lean();
  const folder = request.folderId ? await Folder.findById(request.folderId).lean() : null;

  return {
    name: request.name,
    collectionId: request.collectionId.toString(),
    method: request.method,
    url: request.url,
    headers: request.headers,
    params: request.params,
    body: request.body as Record<string, unknown>,
    authConfig: decryptAuthConfig(
      (request.authConfig ?? collection?.authConfig ?? null) as Record<string, unknown> | null,
    ),
    scripts: {
      pre: [collection?.preRequestScript, folder?.preRequestScript, request.preRequestScript]
        .filter(Boolean)
        .join("\n"),
      test: [request.testScript, folder?.testScript, collection?.testScript].filter(Boolean).join("\n"),
    },
  };
}

export async function buildVariableContext(
  workspaceId: string,
  collectionId: string,
  environmentId?: string,
  local?: Record<string, string>,
) {
  const collection = await Collection.findById(collectionId).lean();
  const environment = environmentId ? await Environment.findById(environmentId).lean() : null;
  const globals = await Environment.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    isGlobalScope: true,
  }).lean();

  return {
    local: buildVariableMap(Object.entries(local ?? {}).map(([key, value]) => ({ key, value }))),
    environment: buildVariableMap(decryptVariables(environment?.variables ?? [])),
    collection: buildVariableMap(decryptVariables(collection?.variables ?? [])),
    global: buildVariableMap(decryptVariables(globals?.variables ?? [])),
  };
}

export async function runExecution(data: ExecutionJobData): Promise<ExecutionResult> {
  const reqDef = data.request
    ? { ...data.request, name: "inline", collectionId: data.collectionId ?? "", scripts: {} }
    : await loadRequestDefinition(data.requestId!, data.collectionId);

  const varCtx = data.collectionId
    ? await buildVariableContext(data.workspaceId, data.collectionId, data.environmentId, data.localVariables)
    : { local: buildVariableMap([]) };

  let execReq: ExecutionRequest = {
    method: reqDef.method,
    url: interpolateValue(reqDef.url, varCtx),
    headers: interpolateValue(reqDef.headers, varCtx),
    params: interpolateValue(reqDef.params, varCtx),
    body: interpolateValue(reqDef.body, varCtx),
    authConfig: interpolateValue(reqDef.authConfig ?? null, varCtx),
  };

  const variables = Object.fromEntries([
    ...(varCtx.local?.entries() ?? []),
    ...("environment" in varCtx ? varCtx.environment?.entries() ?? [] : []),
    ...("collection" in varCtx ? varCtx.collection?.entries() ?? [] : []),
    ...("global" in varCtx ? varCtx.global?.entries() ?? [] : []),
  ]);

  const pre = await runScript("scripts" in reqDef ? reqDef.scripts.pre : undefined, "prerequest", {
    request: execReq,
    variables,
  });
  if (pre.mutatedRequest?.url) execReq.url = pre.mutatedRequest.url;
  if (pre.mutatedRequest?.method) execReq.method = pre.mutatedRequest.method;

  const response = await executeHttp(execReq);
  const test = await runScript("scripts" in reqDef ? reqDef.scripts.test : undefined, "test", {
    request: execReq,
    response: {
      code: response.status,
      status: response.statusText,
      headers: response.headers,
      body: response.body,
    },
    variables: { ...variables, ...pre.environmentChanges },
  });

  await History.create({
    userId: new Types.ObjectId(data.userId),
    workspaceId: new Types.ObjectId(data.workspaceId),
    requestId: data.requestId ? new Types.ObjectId(data.requestId) : null,
    requestSnapshot: execReq,
    response,
    tests: [...pre.tests, ...test.tests],
    ranAt: new Date(),
  });

  return {
    response,
    tests: [...pre.tests, ...test.tests],
    console: [...pre.console, ...test.console],
  };
}

export async function runCollectionJob(data: RunJobData) {
  const run = await Run.findById(data.runId);
  if (!run) return;

  run.status = "running";
  run.startedAt = new Date();
  await run.save();

  const requests = await Request.find({ collectionId: new Types.ObjectId(data.collectionId) })
    .sort({ order: 1 })
    .lean();

  const filtered = requests.filter((r) => {
    if (data.subset?.requestIds?.length && !data.subset.requestIds.includes(r._id.toString())) return false;
    if (data.subset?.folderIds?.length && (!r.folderId || !data.subset.folderIds.includes(r.folderId.toString()))) {
      return false;
    }
    return true;
  });

  const iterations = data.dataFile?.rows?.length || data.iterationCount || 1;
  const report = {
    runId: data.runId,
    status: "completed" as const,
    startedAt: run.startedAt,
    finishedAt: null as Date | null,
    summary: { totalRequests: 0, totalAssertions: 0, passed: 0, failed: 0 },
    iterations: [] as unknown[],
  };

  try {
    for (let i = 0; i < iterations; i++) {
      const local = data.dataFile?.rows?.[i] ?? {};
      const iterationRequests = [];
      for (const req of filtered) {
        if (data.delayMs) await new Promise((r) => setTimeout(r, data.delayMs));
        const result = await runExecution({
          jobId: `${data.runId}-${req._id}`,
          userId: data.userId,
          requestId: req._id.toString(),
          collectionId: data.collectionId,
          workspaceId: data.workspaceId,
          environmentId: data.environmentId,
          localVariables: local,
        });
        const failed = result.tests.filter((t) => !t.passed).length;
        report.summary.totalRequests += 1;
        report.summary.totalAssertions += result.tests.length;
        report.summary.passed += result.tests.filter((t) => t.passed).length;
        report.summary.failed += failed;
        iterationRequests.push({
          requestId: req._id.toString(),
          name: req.name,
          status: result.response.status,
          responseTimeMs: result.response.timings.total,
          tests: result.tests,
        });
        if (data.stopOnFailure && failed > 0) break;
      }
      report.iterations.push({ index: i, requests: iterationRequests });
    }

    run.status = "completed";
    report.finishedAt = new Date();
    run.finishedAt = report.finishedAt;
    run.report = report;
    await run.save();
  } catch (err) {
    logger.error({ err, runId: data.runId }, "Collection run failed");
    run.status = "failed";
    run.finishedAt = new Date();
    await run.save();
  }
}
