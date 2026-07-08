import { Router } from "express";
import { sendSuccess } from "../../common/envelope.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { requireCollectionAccess, requireWorkspaceCollectionRole } from "../../common/middleware/requireResource.js";
import { validateBody } from "../../common/middleware/validate.js";
import { z } from "zod";
import {
  exportCurl,
  exportPostmanCollection,
  importPostmanCollection,
  parseCurl,
} from "./import-export.service.js";
import { Request } from "../../models/Request.js";

const importSchema = z.object({
  workspaceId: z.string(),
  format: z.enum(["postman", "openapi", "swagger"]),
  data: z.record(z.unknown()),
});

const curlImportSchema = z.object({ curlCommand: z.string().min(1) });

export const importExportRouter = Router();
importExportRouter.use(authenticate);

importExportRouter.post("/collections/import", validateBody(importSchema), async (req, res, next) => {
  try {
    if (req.body.format === "postman") {
      const data = await importPostmanCollection(req.body.workspaceId, req.user!.id, req.body.data);
      return sendSuccess(res, data, 201);
    }
    return sendSuccess(res, { message: "OpenAPI/Swagger import stub — use postman format for full import" }, 501);
  } catch (err) {
    return next(err);
  }
});

importExportRouter.get("/collections/:id/export", requireCollectionAccess("viewer"), async (req, res, next) => {
  try {
    const format = typeof req.query.format === "string" ? req.query.format : "postman";
    if (format === "postman") {
      const data = await exportPostmanCollection(req.resource!.collectionId);
      return sendSuccess(res, data);
    }
    return sendSuccess(res, { message: "OpenAPI export is lossy and not fully implemented" }, 501);
  } catch (err) {
    return next(err);
  }
});

importExportRouter.post("/requests/import-curl", validateBody(curlImportSchema), async (req, res, next) => {
  try {
    const data = parseCurl(req.body.curlCommand);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

importExportRouter.get("/requests/:id/export-curl", async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const request = await Request.findById(id).lean();
    if (!request) return next(new Error("Not found"));
    const data = { curl: exportCurl(request) };
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});
