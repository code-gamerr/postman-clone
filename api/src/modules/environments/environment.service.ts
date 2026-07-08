import { Types } from "mongoose";
import { writeAuditLog } from "../../common/audit.js";
import {
  encryptVariables,
  maskVariables,
  mergeVariables,
} from "../../common/crypto.js";
import { AppError } from "../../common/errors.js";
import { Environment } from "../../models/Environment.js";

function serializeEnvironment(
  doc: {
    _id: Types.ObjectId;
    workspaceId: Types.ObjectId;
    name: string;
    variables: unknown[];
    isGlobalScope: boolean;
    createdAt: Date;
    updatedAt: Date;
  },
  reveal = false,
) {
  return {
    id: doc._id.toString(),
    workspaceId: doc.workspaceId.toString(),
    name: doc.name,
    variables: maskVariables(doc.variables as Parameters<typeof maskVariables>[0], reveal),
    isGlobalScope: doc.isGlobalScope,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function ensureGlobalsEnvironment(workspaceId: string) {
  let globals = await Environment.findOne({
    workspaceId: new Types.ObjectId(workspaceId),
    isGlobalScope: true,
  });
  if (!globals) {
    globals = await Environment.create({
      workspaceId: new Types.ObjectId(workspaceId),
      name: "Globals",
      variables: [],
      isGlobalScope: true,
    });
  }
  return globals;
}

export async function listEnvironments(workspaceId: string) {
  await ensureGlobalsEnvironment(workspaceId);
  const environments = await Environment.find({
    workspaceId: new Types.ObjectId(workspaceId),
    isGlobalScope: false,
  })
    .sort({ name: 1 })
    .lean();
  return environments.map((doc) => serializeEnvironment(doc));
}

export async function createEnvironment(
  userId: string,
  workspaceId: string,
  input: { name: string; variables?: unknown[] },
) {
  const environment = await Environment.create({
    workspaceId: new Types.ObjectId(workspaceId),
    name: input.name.trim(),
    variables: encryptVariables((input.variables ?? []) as Parameters<typeof encryptVariables>[0]),
    isGlobalScope: false,
  });

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "environment.created",
    targetType: "environment",
    targetId: environment._id.toString(),
  });

  return serializeEnvironment(environment.toObject());
}

export async function getEnvironment(environmentId: string, workspaceId?: string, reveal = false) {
  const environment = await Environment.findById(environmentId).lean();
  if (!environment) throw new AppError("NOT_FOUND", "Environment not found", 404);
  if (workspaceId && environment.workspaceId.toString() !== workspaceId) {
    throw new AppError("NOT_FOUND", "Environment not found", 404);
  }
  return serializeEnvironment(environment, reveal);
}

export async function updateEnvironment(
  userId: string,
  workspaceId: string,
  environmentId: string,
  input: { name?: string; variables?: unknown[] },
) {
  const environment = await Environment.findById(environmentId);
  if (!environment || environment.workspaceId.toString() !== workspaceId) {
    throw new AppError("NOT_FOUND", "Environment not found", 404);
  }

  if (input.name !== undefined && !environment.isGlobalScope) {
    environment.name = input.name.trim();
  }
  if (input.variables !== undefined) {
    environment.variables = encryptVariables(
      mergeVariables(
        input.variables as Parameters<typeof mergeVariables>[0],
        environment.variables as Parameters<typeof mergeVariables>[1],
      ),
    ) as typeof environment.variables;
  }

  await environment.save();

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "environment.updated",
    targetType: "environment",
    targetId: environmentId,
  });

  return serializeEnvironment(environment.toObject());
}

export async function deleteEnvironment(userId: string, workspaceId: string, environmentId: string) {
  const environment = await Environment.findById(environmentId).lean();
  if (!environment || environment.workspaceId.toString() !== workspaceId) {
    throw new AppError("NOT_FOUND", "Environment not found", 404);
  }
  if (environment.isGlobalScope) {
    throw new AppError("CONFLICT", "Globals environment cannot be deleted", 409);
  }

  await Environment.deleteOne({ _id: environment._id });

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "environment.deleted",
    targetType: "environment",
    targetId: environmentId,
  });

  return { deleted: true };
}

export async function duplicateEnvironment(userId: string, workspaceId: string, environmentId: string) {
  const source = await Environment.findById(environmentId).lean();
  if (!source || source.workspaceId.toString() !== workspaceId || source.isGlobalScope) {
    throw new AppError("NOT_FOUND", "Environment not found", 404);
  }

  const copy = await Environment.create({
    workspaceId: source.workspaceId,
    name: `${source.name} Copy`,
    variables: source.variables,
    isGlobalScope: false,
  });

  await writeAuditLog({
    workspaceId,
    actorId: userId,
    action: "environment.duplicated",
    targetType: "environment",
    targetId: copy._id.toString(),
    metadata: { sourceId: environmentId },
  });

  return serializeEnvironment(copy.toObject());
}

export async function getGlobals(workspaceId: string) {
  const globals = await ensureGlobalsEnvironment(workspaceId);
  return serializeEnvironment(globals.toObject());
}

export async function resolveEnvironmentWorkspace(environmentId: string) {
  if (!Types.ObjectId.isValid(environmentId)) return null;
  const environment = await Environment.findById(environmentId).lean();
  if (!environment) return null;
  return { environment, workspaceId: environment.workspaceId.toString() };
}
