import { Router } from "express";
import { sendSuccess } from "../../common/envelope.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { requireCollectionAccess } from "../../common/middleware/requireResource.js";
import { validateBody } from "../../common/middleware/validate.js";
import { z } from "zod";
import { createMonitor, getMonitor, listMonitorRuns } from "./monitor.service.js";

const createMonitorSchema = z.object({
  name: z.string().optional(),
  cronExpression: z.string().min(1),
  timezone: z.string().optional(),
  environmentId: z.string().optional(),
  notifyOn: z.enum(["always", "failure"]).optional(),
  failureThreshold: z.number().optional(),
  channels: z.array(z.object({ type: z.string(), target: z.string() })).optional(),
});

export const monitorsApiRouter = Router();
monitorsApiRouter.use(authenticate);

monitorsApiRouter.post("/:id/monitors", requireCollectionAccess("editor"), validateBody(createMonitorSchema), async (req, res, next) => {
  try {
    const data = await createMonitor(req.resource!.collectionId, req.resource!.workspaceId, req.body);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

monitorsApiRouter.get("/monitors/:id", async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const data = await getMonitor(id!);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

monitorsApiRouter.get("/monitors/:id/runs", async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const data = await listMonitorRuns(id!);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});
