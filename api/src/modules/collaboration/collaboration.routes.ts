import { Router } from "express";
import { sendSuccess } from "../../common/envelope.js";
import { sha256, encryptSecret } from "../../common/crypto.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { requireCollectionAccess } from "../../common/middleware/requireResource.js";
import { requireRole } from "../../common/middleware/requireRole.js";
import { validateBody } from "../../common/middleware/validate.js";
import { z } from "zod";
import { WebhookDelivery, WebhookSubscription } from "../../models/Collaboration.js";
import { webhookQueue } from "../../queue/queues.js";
import {
  createComment,
  createProposal,
  createShareLink,
  deleteComment,
  listCollectionVersions,
  listComments,
  listNotifications,
  markNotificationRead,
  mergeProposal,
  rejectProposal,
  restoreCollectionVersion,
  saveCollectionVersion,
  searchWorkspace,
} from "./collaboration.service.js";

const commentSchema = z.object({
  body: z.string().min(1),
  workspaceId: z.string(),
  parentCommentId: z.string().optional(),
});
const shareSchema = z.object({ expiresAt: z.string().optional(), password: z.string().optional() });
const proposalSchema = z.object({ targetVersionId: z.string() });
const webhookSchema = z.object({
  url: z.string().url(),
  eventTypes: z.array(z.string()).min(1),
  secret: z.string().min(8),
});

export const collaborationRouter = Router();
export const notificationsRouter = Router();
export const webhooksRouter = Router();
export const searchRouter = Router();

collaborationRouter.use(authenticate);

collaborationRouter.get("/:targetType/:targetId/comments", async (req, res, next) => {
  try {
    const targetType = String(req.params.targetType);
    const targetId = String(req.params.targetId);
    const data = await listComments(targetType, targetId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.post("/:targetType/:targetId/comments", validateBody(commentSchema), async (req, res, next) => {
  try {
    const data = await createComment(
      req.user!.id,
      req.body.workspaceId,
      String(req.params.targetType),
      String(req.params.targetId),
      req.body.body,
      req.body.parentCommentId,
    );
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.delete("/comments/:id", async (req, res, next) => {
  try {
    const data = await deleteComment(req.user!.id, String(req.params.id));
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.get("/:id/versions", requireCollectionAccess("viewer"), async (req, res, next) => {
  try {
    const data = await listCollectionVersions(req.resource!.collectionId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.post("/:id/versions", requireCollectionAccess("editor"), async (req, res, next) => {
  try {
    const data = await saveCollectionVersion(req.resource!.collectionId, req.user!.id, req.body?.message);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.post("/:id/versions/:versionId/restore", requireCollectionAccess("editor"), async (req, res, next) => {
  try {
    const data = await restoreCollectionVersion(req.resource!.collectionId, String(req.params.versionId), req.user!.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.post("/:id/proposals", requireCollectionAccess("editor"), validateBody(proposalSchema), async (req, res, next) => {
  try {
    const data = await createProposal(req.resource!.collectionId, req.user!.id, req.body.targetVersionId);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.post("/:id/share", requireCollectionAccess("editor"), validateBody(shareSchema), async (req, res, next) => {
  try {
    const data = await createShareLink(req.resource!.collectionId, req.body.expiresAt, req.body.password);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.post("/proposals/:id/merge", async (req, res, next) => {
  try {
    const data = await mergeProposal(String(req.params.id));
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

collaborationRouter.post("/proposals/:id/reject", async (req, res, next) => {
  try {
    const data = await rejectProposal(String(req.params.id));
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

searchRouter.use(authenticate);
searchRouter.get("/:id/search", requireRole("viewer"), async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const data = await searchWorkspace(req.workspace!.workspaceId, q);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

notificationsRouter.use(authenticate);
notificationsRouter.get("/", async (req, res, next) => {
  try {
    const data = await listNotifications(req.user!.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

notificationsRouter.patch("/:id/read", async (req, res, next) => {
  try {
    const data = await markNotificationRead(req.user!.id, String(req.params.id));
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

webhooksRouter.use(authenticate);
webhooksRouter.get("/:id/webhooks", requireRole("admin"), async (req, res, next) => {
  try {
    const subs = await WebhookSubscription.find({ workspaceId: req.workspace!.workspaceId }).lean();
    return sendSuccess(res, subs);
  } catch (err) {
    return next(err);
  }
});

webhooksRouter.post("/:id/webhooks", requireRole("admin"), validateBody(webhookSchema), async (req, res, next) => {
  try {
    const sub = await WebhookSubscription.create({
      workspaceId: req.workspace!.workspaceId,
      url: req.body.url,
      eventTypes: req.body.eventTypes,
      secretHash: encryptSecret(req.body.secret),
    });
    return sendSuccess(res, sub, 201);
  } catch (err) {
    return next(err);
  }
});

webhooksRouter.delete("/webhooks/:id", async (req, res, next) => {
  try {
    await WebhookSubscription.deleteOne({ _id: req.params.id });
    return sendSuccess(res, { deleted: true });
  } catch (err) {
    return next(err);
  }
});

webhooksRouter.get("/webhooks/:id/deliveries", async (req, res, next) => {
  try {
    const deliveries = await WebhookDelivery.find({ subscriptionId: req.params.id }).sort({ createdAt: -1 }).limit(50).lean();
    return sendSuccess(res, deliveries);
  } catch (err) {
    return next(err);
  }
});

export async function dispatchWebhook(workspaceId: string, eventType: string, payload: Record<string, unknown>) {
  const subs = await WebhookSubscription.find({ workspaceId, eventTypes: eventType }).lean();
  for (const sub of subs) {
    const delivery = await WebhookDelivery.create({
      subscriptionId: sub._id,
      eventType,
      payload,
      status: "pending",
      attempts: 0,
    });
    await webhookQueue.add("deliver", {
      deliveryId: delivery._id.toString(),
      url: sub.url,
      payload,
      secretEncrypted: sub.secretHash,
    });
  }
}
