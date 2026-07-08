import { Router } from "express";
import { sendList, sendSuccess } from "../../common/envelope.js";
import { AppError } from "../../common/errors.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { requireRole } from "../../common/middleware/requireRole.js";
import { validateBody } from "../../common/middleware/validate.js";
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  listQuerySchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from "./workspace.schemas.js";
import {
  acceptInvite,
  createWorkspace,
  deleteWorkspace,
  getWorkspace,
  inviteMember,
  listActivity,
  listAuditLog,
  listMembers,
  listWorkspaces,
  rejectInvite,
  removeMember,
  updateMemberRole,
  updateWorkspace,
} from "./workspace.service.js";

export const workspacesRouter = Router();
export const invitesRouter = Router();

workspacesRouter.use(authenticate);

workspacesRouter.get("/", async (req, res, next) => {
  try {
    const data = await listWorkspaces(req.user!.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.post("/", validateBody(createWorkspaceSchema), async (req, res, next) => {
  try {
    const data = await createWorkspace(req.user!.id, req.body);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.get("/:id", requireRole("viewer"), async (req, res, next) => {
  try {
    const data = await getWorkspace(req.user!.id, req.workspace!.workspaceId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.patch("/:id", requireRole("admin"), validateBody(updateWorkspaceSchema), async (req, res, next) => {
  try {
    const data = await updateWorkspace(req.user!.id, req.workspace!.workspaceId, req.body);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.delete("/:id", requireRole("owner"), async (req, res, next) => {
  try {
    const data = await deleteWorkspace(req.user!.id, req.workspace!.workspaceId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.get("/:id/members", requireRole("viewer"), async (req, res, next) => {
  try {
    const data = await listMembers(req.workspace!.workspaceId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.post("/:id/invite", requireRole("admin"), validateBody(inviteMemberSchema), async (req, res, next) => {
  try {
    const data = await inviteMember(req.user!.id, req.workspace!.workspaceId, req.body);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.patch(
  "/:id/members/:userId",
  requireRole("admin"),
  validateBody(updateMemberRoleSchema),
  async (req, res, next) => {
    try {
      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
      if (!userId) return next(new AppError("VALIDATION_ERROR", "User id is required", 400));
      const data = await updateMemberRole(req.user!.id, req.workspace!.workspaceId, userId, req.body.role);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  },
);

workspacesRouter.delete("/:id/members/:userId", requireRole("admin"), async (req, res, next) => {
  try {
    const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
    if (!userId) return next(new Error("userId required"));
    const data = await removeMember(req.user!.id, req.workspace!.workspaceId, userId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.get("/:id/audit-log", requireRole("admin"), async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const result = await listAuditLog(req.workspace!.workspaceId, query.limit, query.cursor);
    return sendList(res, result.items, result.pagination);
  } catch (err) {
    return next(err);
  }
});

workspacesRouter.get("/:id/activity", requireRole("viewer"), async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const result = await listActivity(req.workspace!.workspaceId, query.limit, query.cursor);
    return sendList(res, result.items, result.pagination);
  } catch (err) {
    return next(err);
  }
});

invitesRouter.post("/:token/accept", authenticate, async (req, res, next) => {
  try {
    const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
    if (!token) return next(new AppError("VALIDATION_ERROR", "Invite token is required", 400));
    const data = await acceptInvite(req.user!.id, token);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

invitesRouter.post("/:token/reject", async (req, res, next) => {
  try {
    const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
    if (!token) return next(new AppError("VALIDATION_ERROR", "Invite token is required", 400));
    const data = await rejectInvite(token);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});
