import { Router } from "express";
import { sendSuccess } from "../../common/envelope.js";
import { AppError } from "../../common/errors.js";
import { roleMeetsMinimum } from "../../common/rbac.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { loadMembership, requireRole } from "../../common/middleware/requireRole.js";
import { validateBody } from "../../common/middleware/validate.js";
import { createEnvironmentSchema, updateEnvironmentSchema } from "./environment.schemas.js";
import {
  createEnvironment,
  deleteEnvironment,
  duplicateEnvironment,
  getEnvironment,
  getGlobals,
  listEnvironments,
  resolveEnvironmentWorkspace,
  updateEnvironment,
} from "./environment.service.js";

function envIdParam(req: { params: { id?: string | string[] } }) {
  return Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
}

async function requireEnvironmentEditor(userId: string, environmentId: string) {
  const resolved = await resolveEnvironmentWorkspace(environmentId);
  if (!resolved) throw new AppError("NOT_FOUND", "Environment not found", 404);

  const membership = await loadMembership(userId, resolved.workspaceId);
  if (!membership || !roleMeetsMinimum(membership.role, "editor")) {
    throw new AppError("FORBIDDEN", "Insufficient permissions", 403);
  }

  return resolved.workspaceId;
}

async function requireEnvironmentViewer(userId: string, environmentId: string) {
  const resolved = await resolveEnvironmentWorkspace(environmentId);
  if (!resolved) throw new AppError("NOT_FOUND", "Environment not found", 404);

  const membership = await loadMembership(userId, resolved.workspaceId);
  if (!membership) throw new AppError("NOT_FOUND", "Environment not found", 404);

  return resolved.workspaceId;
}

export const environmentsRouter = Router();
export const environmentByIdRouter = Router();

environmentsRouter.use(authenticate);

environmentsRouter.get("/:id/environments", requireRole("viewer"), async (req, res, next) => {
  try {
    const data = await listEnvironments(req.workspace!.workspaceId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

environmentsRouter.get("/:id/globals", requireRole("viewer"), async (req, res, next) => {
  try {
    const data = await getGlobals(req.workspace!.workspaceId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

environmentsRouter.patch(
  "/:id/globals",
  requireRole("editor"),
  validateBody(updateEnvironmentSchema),
  async (req, res, next) => {
    try {
      const globals = await getGlobals(req.workspace!.workspaceId);
      const data = await updateEnvironment(req.user!.id, req.workspace!.workspaceId, globals.id, req.body);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  },
);

environmentsRouter.post(
  "/:id/environments",
  requireRole("editor"),
  validateBody(createEnvironmentSchema),
  async (req, res, next) => {
    try {
      const data = await createEnvironment(req.user!.id, req.workspace!.workspaceId, req.body);
      return sendSuccess(res, data, 201);
    } catch (err) {
      return next(err);
    }
  },
);

environmentByIdRouter.use(authenticate);

environmentByIdRouter.get("/:id", async (req, res, next) => {
  try {
    const envId = envIdParam(req);
    if (!envId) return next(new AppError("VALIDATION_ERROR", "Environment id required", 400));
    await requireEnvironmentViewer(req.user!.id, envId);
    const data = await getEnvironment(envId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

environmentByIdRouter.patch("/:id", validateBody(updateEnvironmentSchema), async (req, res, next) => {
  try {
    const envId = envIdParam(req);
    if (!envId) return next(new AppError("VALIDATION_ERROR", "Environment id required", 400));
    const workspaceId = await requireEnvironmentEditor(req.user!.id, envId);
    const data = await updateEnvironment(req.user!.id, workspaceId, envId, req.body);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

environmentByIdRouter.delete("/:id", async (req, res, next) => {
  try {
    const envId = envIdParam(req);
    if (!envId) return next(new AppError("VALIDATION_ERROR", "Environment id required", 400));
    const workspaceId = await requireEnvironmentEditor(req.user!.id, envId);
    const data = await deleteEnvironment(req.user!.id, workspaceId, envId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

environmentByIdRouter.post("/:id/duplicate", async (req, res, next) => {
  try {
    const envId = envIdParam(req);
    if (!envId) return next(new AppError("VALIDATION_ERROR", "Environment id required", 400));
    const workspaceId = await requireEnvironmentEditor(req.user!.id, envId);
    const data = await duplicateEnvironment(req.user!.id, workspaceId, envId);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});
