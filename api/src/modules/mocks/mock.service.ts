import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { randomToken, sha256 } from "../../common/crypto.js";
import { AppError } from "../../common/errors.js";
import { interpolateString } from "../variables/variable-resolver.js";
import { MockCallLog, MockServer } from "../../models/MockServer.js";
import { Request } from "../../models/Request.js";

export async function createMockServer(collectionId: string, workspaceId: string, input: { name?: string; isPublic?: boolean; responseDelayMs?: number }) {
  const token = randomToken(24);
  const mock = await MockServer.create({
    collectionId: new Types.ObjectId(collectionId),
    workspaceId: new Types.ObjectId(workspaceId),
    name: input.name ?? "Mock Server",
    urlToken: token,
    isPublic: input.isPublic ?? true,
    responseDelayMs: input.responseDelayMs ?? 0,
  });
  return { id: mock._id.toString(), urlToken: token, mockUrl: `/mock/${token}` };
}

export async function getMockServer(mockId: string) {
  const mock = await MockServer.findById(mockId).lean();
  if (!mock) throw new AppError("NOT_FOUND", "Mock server not found", 404);
  return mock;
}

function pathMatchScore(template: string, path: string) {
  const tParts = template.split("/").filter(Boolean);
  const pParts = path.split("/").filter(Boolean);
  if (tParts.length !== pParts.length) return -1;
  let score = 0;
  for (let i = 0; i < tParts.length; i++) {
    const t = tParts[i]!;
    const p = pParts[i]!;
    if (t.startsWith(":")) score += 1;
    else if (t !== p) return -1;
    else score += 10;
  }
  return score;
}

function matchPath(template: string, path: string) {
  return pathMatchScore(template, path) >= 0;
}

export async function handleMockRequest(token: string, method: string, path: string, headers: Record<string, string>, ip: string) {
  const mock = await MockServer.findOne({ urlToken: token }).lean();
  if (!mock) return { status: 404, body: { error: "Mock server not found" } };

  const requests = await Request.find({ collectionId: mock.collectionId }).lean();
  const candidates = requests
    .map((r) => {
      try {
        const u = new URL(r.url, "http://mock.local");
        if (r.method !== method) return null;
        const score = pathMatchScore(u.pathname, path);
        return score >= 0 ? { request: r, score } : null;
      } catch {
        return null;
      }
    })
    .filter((c): c is { request: (typeof requests)[number]; score: number } => c !== null)
    .sort((a, b) => b.score - a.score);

  const matched = candidates[0]?.request;

  if (!matched) {
    await MockCallLog.create({
      mockServerId: mock._id,
      method,
      path,
      matchedRequestId: null,
      statusCodeReturned: 404,
      headers,
      ip,
    });
    return { status: 404, body: { error: "No matching mock example" } };
  }

  let example = matched?.examples?.[0];
  const responseId = headers["x-mock-response-id"] || headers["x-mock-response-name"];
  if (matched && responseId && matched.examples?.length) {
    example = matched.examples.find((e) => e.name === responseId) ?? example;
  }

  const delay = typeof mock.responseDelayMs === "number" ? mock.responseDelayMs : 0;
  if (delay > 0) await new Promise((r) => setTimeout(r, delay));

  const statusCode = example?.statusCode ?? 200;
  let body = example?.body ?? { message: "Mock response" };
  if (typeof body === "string") body = interpolateString(body, {});
  else if (body && typeof body === "object") body = JSON.parse(interpolateString(JSON.stringify(body), {}));

  await MockCallLog.create({
    mockServerId: mock._id,
    method,
    path,
    matchedRequestId: matched?._id ?? null,
    statusCodeReturned: statusCode,
    headers,
    ip,
  });

  return { status: statusCode, body, headers: example?.headers ?? { "Content-Type": "application/json" } };
}

export async function listMockLogs(mockId: string) {
  const logs = await MockCallLog.find({ mockServerId: new Types.ObjectId(mockId) })
    .sort({ timestamp: -1 })
    .limit(100)
    .lean();
  return logs;
}
