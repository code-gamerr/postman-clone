import { Types } from "mongoose";
import { writeAuditLog } from "../../common/audit.js";
import {
  decryptAuthConfig,
  decryptVariables,
  encryptAuthConfig,
  encryptVariables,
  maskAuthConfig,
  maskVariables,
  mergeVariables,
} from "../../common/crypto.js";
import { AppError } from "../../common/errors.js";
import { Collection } from "../../models/Collection.js";
import { Folder } from "../../models/Folder.js";
import { Request } from "../../models/Request.js";
import type {
  CreateCollectionInput,
  CreateFolderInput,
  CreateRequestInput,
  UpdateCollectionInput,
} from "./collection.schemas.js";
import type { z } from "zod";
import { updateFolderSchema } from "./collection.schemas.js";

type UpdateFolderInput = z.infer<typeof updateFolderSchema>;

function serializeCollection(
  doc: {
    _id: Types.ObjectId;
    workspaceId: Types.ObjectId;
    name: string;
    description: string;
    variables: unknown[];
    authConfig: unknown;
    preRequestScript: string | null;
    testScript: string | null;
    order: number;
    createdBy: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
  },
  reveal = false,
) {
  return {
    id: doc._id.toString(),
    workspaceId: doc.workspaceId.toString(),
    name: doc.name,
    description: doc.description,
    variables: maskVariables(doc.variables as Parameters<typeof maskVariables>[0], reveal),
    authConfig: maskAuthConfig(doc.authConfig as Record<string, unknown> | null, reveal),
    preRequestScript: doc.preRequestScript,
    testScript: doc.testScript,
    order: doc.order,
    createdBy: doc.createdBy.toString(),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function serializeFolder(
  doc: {
    _id: Types.ObjectId;
    collectionId: Types.ObjectId;
    parentFolderId: Types.ObjectId | null;
    name: string;
    description: string;
    authConfig: unknown;
    preRequestScript: string | null;
    testScript: string | null;
    order: number;
    createdAt: Date;
    updatedAt: Date;
  },
  reveal = false,
) {
  return {
    id: doc._id.toString(),
    collectionId: doc.collectionId.toString(),
    parentFolderId: doc.parentFolderId?.toString() ?? null,
    name: doc.name,
    description: doc.description,
    authConfig: maskAuthConfig(doc.authConfig as Record<string, unknown> | null, reveal),
    preRequestScript: doc.preRequestScript,
    testScript: doc.testScript,
    order: doc.order,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function serializeRequest(
  doc: {
    _id: Types.ObjectId;
    collectionId: Types.ObjectId;
    folderId: Types.ObjectId | null;
    name: string;
    method: string;
    url: string;
    params: unknown[];
    headers: unknown[];
    body: unknown;
    authConfig: unknown;
    preRequestScript: string | null;
    testScript: string | null;
    examples: unknown[];
    order: number;
    createdAt: Date;
    updatedAt: Date;
  },
  reveal = false,
) {
  return {
    id: doc._id.toString(),
    collectionId: doc.collectionId.toString(),
    folderId: doc.folderId?.toString() ?? null,
    name: doc.name,
    method: doc.method,
    url: doc.url,
    params: doc.params,
    headers: doc.headers,
    body: doc.body,
    authConfig: maskAuthConfig(doc.authConfig as Record<string, unknown> | null, reveal),
    preRequestScript: doc.preRequestScript,
    testScript: doc.testScript,
    examples: doc.examples,
    order: doc.order,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function assertCollectionInWorkspace(collectionId: string, workspaceId: string) {
  const collection = await Collection.findById(collectionId).lean();
  if (!collection || collection.workspaceId.toString() !== workspaceId) {
    throw new AppError("NOT_FOUND", "Collection not found", 404);
  }
  return collection;
}

async function assertFolderInCollection(folderId: string, collectionId: string) {
  const folder = await Folder.findById(folderId).lean();
  if (!folder || folder.collectionId.toString() !== collectionId) {
    throw new AppError("NOT_FOUND", "Folder not found", 404);
  }
  return folder;
}

async function isFolderDescendant(folderId: string, candidateParentId: string) {
  let current: string | null = candidateParentId;
  const seen = new Set<string>();
  while (current) {
    if (current === folderId) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    const folder = await Folder.findById(current).lean() as { parentFolderId?: Types.ObjectId | null } | null;
    if (!folder) break;
    current = folder.parentFolderId?.toString() ?? null;
  }
  return false;
}

export async function listCollections(workspaceId: string) {
  const collections = await Collection.find({ workspaceId: new Types.ObjectId(workspaceId) })
    .sort({ order: 1, createdAt: 1 })
    .lean();
  return collections.map((doc) => serializeCollection(doc));
}

export async function createCollection(userId: string, workspaceId: string, input: CreateCollectionInput) {
  const collection = await Collection.create({
    workspaceId: new Types.ObjectId(workspaceId),
    name: input.name.trim(),
    description: input.description ?? "",
    variables: encryptVariables(input.variables ?? []),
    authConfig: encryptAuthConfig(input.authConfig ?? { type: "noauth" }),
    preRequestScript: input.preRequestScript ?? null,
    testScript: input.testScript ?? null,
    order: input.order ?? Date.now(),
    createdBy: new Types.ObjectId(userId),
  });

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "collection.created",
    targetType: "collection",
    targetId: collection._id.toString(),
  });

  return serializeCollection(collection.toObject());
}

export async function getCollection(collectionId: string, reveal = false) {
  const collection = await Collection.findById(collectionId).lean();
  if (!collection) throw new AppError("NOT_FOUND", "Collection not found", 404);
  return serializeCollection(collection, reveal);
}

export async function updateCollection(
  userId: string,
  workspaceId: string,
  collectionId: string,
  input: UpdateCollectionInput,
) {
  await assertCollectionInWorkspace(collectionId, workspaceId);
  const collection = await Collection.findById(collectionId);
  if (!collection) throw new AppError("NOT_FOUND", "Collection not found", 404);

  if (input.name !== undefined) collection.name = input.name.trim();
  if (input.description !== undefined) collection.description = input.description;
  if (input.variables !== undefined) {
    collection.variables = encryptVariables(
      mergeVariables(input.variables, collection.variables as Parameters<typeof mergeVariables>[1]),
    ) as typeof collection.variables;
  }
  if (input.authConfig !== undefined) collection.authConfig = encryptAuthConfig(input.authConfig) ?? collection.authConfig;
  if (input.preRequestScript !== undefined) collection.preRequestScript = input.preRequestScript;
  if (input.testScript !== undefined) collection.testScript = input.testScript;
  if (input.order !== undefined) collection.order = input.order;

  await collection.save();

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "collection.updated",
    targetType: "collection",
    targetId: collectionId,
  });

  return serializeCollection(collection.toObject());
}

export async function deleteCollection(userId: string, workspaceId: string, collectionId: string) {
  await assertCollectionInWorkspace(collectionId, workspaceId);

  await Request.deleteMany({ collectionId: new Types.ObjectId(collectionId) });
  await Folder.deleteMany({ collectionId: new Types.ObjectId(collectionId) });
  await Collection.deleteOne({ _id: new Types.ObjectId(collectionId) });

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "collection.deleted",
    targetType: "collection",
    targetId: collectionId,
  });

  return { deleted: true };
}

export async function createFolder(collectionId: string, input: CreateFolderInput) {
  if (input.parentFolderId) {
    await assertFolderInCollection(input.parentFolderId, collectionId);
  }

  const folder = await Folder.create({
    collectionId: new Types.ObjectId(collectionId),
    parentFolderId: input.parentFolderId ? new Types.ObjectId(input.parentFolderId) : null,
    name: input.name.trim(),
    description: input.description ?? "",
    authConfig: encryptAuthConfig(input.authConfig ?? null),
    preRequestScript: input.preRequestScript ?? null,
    testScript: input.testScript ?? null,
    order: input.order ?? Date.now(),
  });

  return serializeFolder(folder.toObject());
}

export async function updateFolder(folderId: string, collectionId: string, input: UpdateFolderInput) {
  const folder = await Folder.findById(folderId);
  if (!folder || folder.collectionId.toString() !== collectionId) {
    throw new AppError("NOT_FOUND", "Folder not found", 404);
  }

  if (input.parentFolderId !== undefined) {
    if (input.parentFolderId) {
      if (input.parentFolderId === folderId) {
        throw new AppError("VALIDATION_ERROR", "Folder cannot be its own parent", 400);
      }
      await assertFolderInCollection(input.parentFolderId, collectionId);
      if (await isFolderDescendant(folderId, input.parentFolderId)) {
        throw new AppError("VALIDATION_ERROR", "Folder cannot be moved into its own descendant", 400);
      }
      folder.parentFolderId = new Types.ObjectId(input.parentFolderId);
    } else {
      folder.parentFolderId = null;
    }
  }
  if (input.name !== undefined) folder.name = input.name.trim();
  if (input.description !== undefined) folder.description = input.description;
  if (input.authConfig !== undefined) folder.authConfig = encryptAuthConfig(input.authConfig) ?? folder.authConfig;
  if (input.preRequestScript !== undefined) folder.preRequestScript = input.preRequestScript;
  if (input.testScript !== undefined) folder.testScript = input.testScript;
  if (input.order !== undefined) folder.order = input.order;

  await folder.save();
  return serializeFolder(folder.toObject());
}

export async function deleteFolder(folderId: string, collectionId: string) {
  const folder = await Folder.findById(folderId).lean();
  if (!folder || folder.collectionId.toString() !== collectionId) {
    throw new AppError("NOT_FOUND", "Folder not found", 404);
  }

  const childFolders = await Folder.find({ parentFolderId: folder._id }).lean();
  for (const child of childFolders) {
    await deleteFolder(child._id.toString(), collectionId);
  }

  await Request.deleteMany({ folderId: folder._id });
  await Folder.deleteOne({ _id: folder._id });

  return { deleted: true };
}

export async function createRequest(collectionId: string, input: CreateRequestInput) {
  if (input.folderId) {
    await assertFolderInCollection(input.folderId, collectionId);
  }

  const request = await Request.create({
    collectionId: new Types.ObjectId(collectionId),
    folderId: input.folderId ? new Types.ObjectId(input.folderId) : null,
    name: input.name.trim(),
    method: input.method,
    url: input.url ?? "",
    params: input.params ?? [],
    headers: input.headers ?? [],
    body: input.body ?? { mode: "none" },
    authConfig: encryptAuthConfig(input.authConfig ?? null),
    preRequestScript: input.preRequestScript ?? null,
    testScript: input.testScript ?? null,
    examples: input.examples ?? [],
    order: input.order ?? Date.now(),
  });

  return serializeRequest(request.toObject());
}

export async function getRequest(requestId: string, reveal = false) {
  const request = await Request.findById(requestId).lean();
  if (!request) throw new AppError("NOT_FOUND", "Request not found", 404);
  return serializeRequest(request, reveal);
}

export async function updateRequest(requestId: string, collectionId: string, input: Partial<CreateRequestInput>) {
  const request = await Request.findById(requestId);
  if (!request || request.collectionId.toString() !== collectionId) {
    throw new AppError("NOT_FOUND", "Request not found", 404);
  }

  if (input.folderId !== undefined) {
    if (input.folderId) {
      await assertFolderInCollection(input.folderId, collectionId);
      request.folderId = new Types.ObjectId(input.folderId);
    } else {
      request.folderId = null;
    }
  }
  if (input.name !== undefined) request.name = input.name.trim();
  if (input.method !== undefined) request.method = input.method;
  if (input.url !== undefined) request.url = input.url;
  if (input.params !== undefined) request.params = input.params;
  if (input.headers !== undefined) request.headers = input.headers;
  if (input.body !== undefined) request.body = input.body;
  if (input.authConfig !== undefined) request.authConfig = encryptAuthConfig(input.authConfig) ?? request.authConfig;
  if (input.preRequestScript !== undefined) request.preRequestScript = input.preRequestScript;
  if (input.testScript !== undefined) request.testScript = input.testScript;
  if (input.order !== undefined) request.order = input.order;

  await request.save();
  return serializeRequest(request.toObject());
}

export async function deleteRequest(requestId: string, collectionId: string) {
  const result = await Request.deleteOne({
    _id: new Types.ObjectId(requestId),
    collectionId: new Types.ObjectId(collectionId),
  });
  if (result.deletedCount === 0) throw new AppError("NOT_FOUND", "Request not found", 404);
  return { deleted: true };
}

export async function listCollectionTree(collectionId: string) {
  const [folders, requests] = await Promise.all([
    Folder.find({ collectionId: new Types.ObjectId(collectionId) }).sort({ order: 1 }).lean(),
    Request.find({ collectionId: new Types.ObjectId(collectionId) }).sort({ order: 1 }).lean(),
  ]);

  return {
    folders: folders.map((doc) => serializeFolder(doc)),
    requests: requests.map((doc) => serializeRequest(doc)),
  };
}
