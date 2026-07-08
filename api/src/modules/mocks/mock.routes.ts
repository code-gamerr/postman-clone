import { Router } from "express";
import { sendSuccess } from "../../common/envelope.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { requireCollectionAccess } from "../../common/middleware/requireResource.js";
import { validateBody } from "../../common/middleware/validate.js";
import { z } from "zod";
import { createMockServer, getMockServer, handleMockRequest, listMockLogs } from "./mock.service.js";

const createMockSchema = z.object({
  name: z.string().optional(),
  isPublic: z.boolean().optional(),
  responseDelayMs: z.number().optional(),
});

export const mocksApiRouter = Router();
export const mockPublicRouter = Router();

mocksApiRouter.use(authenticate);

mocksApiRouter.post("/:id/mocks", requireCollectionAccess("editor"), validateBody(createMockSchema), async (req, res, next) => {
  try {
    const data = await createMockServer(req.resource!.collectionId, req.resource!.workspaceId, req.body);
    return sendSuccess(res, data, 201);
  } catch (err) {
    return next(err);
  }
});

mocksApiRouter.get("/mocks/:id", async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const data = await getMockServer(id!);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

mocksApiRouter.get("/mocks/:id/logs", async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const data = await listMockLogs(id!);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

mockPublicRouter.all("/:token/*", async (req, res, next) => {
  try {
    const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
    const path = req.path.replace(`/${token}`, "") || "/";
    const result = await handleMockRequest(token!, req.method, path, req.headers as Record<string, string>, req.ip ?? "");
    return res.status(result.status).json(result.body);
  } catch (err) {
    return next(err);
  }
});

mockPublicRouter.all("/:token", async (req, res, next) => {
  try {
    const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
    const result = await handleMockRequest(token!, req.method, "/", req.headers as Record<string, string>, req.ip ?? "");
    return res.status(result.status).json(result.body);
  } catch (err) {
    return next(err);
  }
});
