import { Router } from "express";
import { sendList, sendSuccess } from "../../common/envelope.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { requireCollectionAccess } from "../../common/middleware/requireResource.js";
import { validateBody } from "../../common/middleware/validate.js";
import { listQuerySchema } from "../workspaces/workspace.schemas.js";
import { executeSchema, runCollectionSchema } from "./execute.schemas.js";
import {
  deleteHistory,
  executeRequest,
  getRun,
  listHistory,
  listRuns,
  startCollectionRun,
} from "./execute.service.js";

export const executeRouter = Router();
export const historyRouter = Router();
export const runsRouter = Router();

executeRouter.use(authenticate);
executeRouter.post("/", validateBody(executeSchema), async (req, res, next) => {
  try {
    const data = await executeRequest(req.user!.id, req.body);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

historyRouter.use(authenticate);
historyRouter.get("/history", async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const requestId = typeof req.query["filter[requestId]"] === "string" ? req.query["filter[requestId]"] : undefined;
    const result = await listHistory(req.user!.id, query.limit, query.cursor, requestId);
    return sendList(res, result.items, result.pagination);
  } catch (err) {
    return next(err);
  }
});

historyRouter.delete("/history/:id", async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const data = await deleteHistory(req.user!.id, id!);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

runsRouter.use(authenticate);

runsRouter.post("/:id/run", requireCollectionAccess("viewer"), validateBody(runCollectionSchema), async (req, res, next) => {
  try {
    const data = await startCollectionRun(req.user!.id, req.resource!.collectionId, req.body);
    return sendSuccess(res, data, req.body.mode === "async" ? 202 : 200);
  } catch (err) {
    return next(err);
  }
});

runsRouter.get("/:id/runs", requireCollectionAccess("viewer"), async (req, res, next) => {
  try {
    const data = await listRuns(req.resource!.collectionId, req.user!.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

runsRouter.get("/runs/:id", async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const data = await getRun(id!, req.user!.id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});
