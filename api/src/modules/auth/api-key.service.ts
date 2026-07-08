import { Types } from "mongoose";
import { randomToken, sha256 } from "../../common/crypto.js";
import { AppError } from "../../common/errors.js";
import { ApiKey } from "../../models/ApiKey.js";

export async function createApiKey(userId: string, name: string, workspaceId?: string) {
  const rawKey = `pk_live_${randomToken(32)}`;
  const key = await ApiKey.create({
    userId: new Types.ObjectId(userId),
    workspaceId: workspaceId ? new Types.ObjectId(workspaceId) : null,
    name: name.trim(),
    keyHash: sha256(rawKey),
    prefix: rawKey.slice(0, 12),
  });
  return {
    id: key._id.toString(),
    name: key.name,
    key: rawKey,
    workspaceId: key.workspaceId?.toString() ?? null,
    createdAt: key.createdAt,
  };
}

export async function listApiKeys(userId: string) {
  const keys = await ApiKey.find({ userId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).lean();
  return keys.map((k) => ({
    id: k._id.toString(),
    name: k.name,
    prefix: k.prefix,
    workspaceId: k.workspaceId?.toString() ?? null,
    lastUsedAt: k.lastUsedAt,
    createdAt: k.createdAt,
  }));
}

export async function revokeApiKey(userId: string, keyId: string) {
  const result = await ApiKey.deleteOne({ _id: new Types.ObjectId(keyId), userId: new Types.ObjectId(userId) });
  if (result.deletedCount === 0) throw new AppError("NOT_FOUND", "API key not found", 404);
  return { revoked: true };
}

export async function resolveApiKeyUser(token: string) {
  if (!token.startsWith("pk_live_")) return null;
  const key = await ApiKey.findOne({ keyHash: sha256(token) }).lean();
  if (!key) return null;
  await ApiKey.updateOne({ _id: key._id }, { lastUsedAt: new Date() });
  return { userId: key.userId.toString(), workspaceId: key.workspaceId?.toString() ?? null };
}
