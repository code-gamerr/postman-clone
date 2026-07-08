import { Router } from "express";
import { sendSuccess } from "../../common/envelope.js";
import { AppError } from "../../common/errors.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import {
  requireCollectionAccess,
  requireFolderAccess,
  requireRequestAccess,
  requireWorkspaceCollectionRole,
} from "../../common/middleware/requireResource.js";
import { validateBody } from "../../common/middleware/validate.js";
import {
  createCollectionSchema,
  createFolderSchema,
  createRequestSchema,
  updateCollectionSchema,
  updateFolderSchema,
  updateRequestSchema,
} from "./collection.schemas.js";
import {
  createCollection,
  createFolder,
  createRequest,
  deleteCollection,
  deleteFolder,
  deleteRequest,
  getCollection,
  getRequest,
  listCollectionTree,
  listCollections,
  updateCollection,
  updateFolder,
  updateRequest,
} from "./collection.service.js";

export const collectionsRouter = Router();
export const foldersRouter = Router();
export const requestsRouter = Router();

collectionsRouter.use(authenticate);

collectionsRouter.get(
  "/:id/collections",
  requireWorkspaceCollectionRole("viewer"),
  async (req, res, next) => {
    try {
      const data = await listCollections(req.resource!.workspaceId);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  },
);

collectionsRouter.post(
  "/:id/collections",
  requireWorkspaceCollectionRole("editor"),
  validateBody(createCollectionSchema),
  async (req, res, next) => {
    try {
      const data = await createCollection(req.user!.id, req.resource!.workspaceId, req.body);
      return sendSuccess(res, data, 201);
    } catch (err) {
      return next(err);
    }
  },
);

const collectionByIdRouter = Router({ mergeParams: true });
collectionByIdRouter.use(authenticate);

collectionByIdRouter.get("/:id", requireCollectionAccess("viewer"), async (req, res, next) => {
  try {
    const [collection, tree] = await Promise.all([
      getCollection(req.resource!.collectionId),
      listCollectionTree(req.resource!.collectionId),
    ]);
    return sendSuccess(res, { ...collection, ...tree });
  } catch (err) {
    return next(err);
  }
});

collectionByIdRouter.patch(
  "/:id",
  requireCollectionAccess("editor"),
  validateBody(updateCollectionSchema),
  async (req, res, next) => {
    try {
      const data = await updateCollection(
        req.user!.id,
        req.resource!.workspaceId,
        req.resource!.collectionId,
        req.body,
      );
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  },
);

collectionByIdRouter.delete("/:id", requireCollectionAccess("editor"), async (req, res, next) => {
  try {
    const data = await deleteCollection(req.user!.id, req.resource!.workspaceId, req.resource!.collectionId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

collectionByIdRouter.post(
  "/:id/folders",
  requireCollectionAccess("editor"),
  validateBody(createFolderSchema),
  async (req, res, next) => {
    try {
      const data = await createFolder(req.resource!.collectionId, req.body);
      return sendSuccess(res, data, 201);
    } catch (err) {
      return next(err);
    }
  },
);

collectionByIdRouter.post(
  "/:id/requests",
  requireCollectionAccess("editor"),
  validateBody(createRequestSchema),
  async (req, res, next) => {
    try {
      const data = await createRequest(req.resource!.collectionId, req.body);
      return sendSuccess(res, data, 201);
    } catch (err) {
      return next(err);
    }
  },
);

foldersRouter.use(authenticate);

function paramId(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

foldersRouter.patch(
  "/:id",
  requireFolderAccess("editor"),
  validateBody(updateFolderSchema),
  async (req, res, next) => {
    try {
      const folderId = paramId(req.params.id);
      if (!folderId) return next(new AppError("VALIDATION_ERROR", "Folder id required", 400));
      const data = await updateFolder(folderId, req.resource!.collectionId, req.body);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  },
);

foldersRouter.delete("/:id", requireFolderAccess("editor"), async (req, res, next) => {
  try {
    const folderId = paramId(req.params.id);
    if (!folderId) return next(new AppError("VALIDATION_ERROR", "Folder id required", 400));
    const data = await deleteFolder(folderId, req.resource!.collectionId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

requestsRouter.use(authenticate);

requestsRouter.get("/:id", requireRequestAccess("viewer"), async (req, res, next) => {
  try {
    const requestId = paramId(req.params.id);
    if (!requestId) return next(new AppError("VALIDATION_ERROR", "Request id required", 400));
    const data = await getRequest(requestId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

requestsRouter.patch(
  "/:id",
  requireRequestAccess("editor"),
  validateBody(updateRequestSchema),
  async (req, res, next) => {
    try {
      const requestId = paramId(req.params.id);
      if (!requestId) return next(new AppError("VALIDATION_ERROR", "Request id required", 400));
      const data = await updateRequest(requestId, req.resource!.collectionId, req.body);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  },
);

requestsRouter.delete("/:id", requireRequestAccess("editor"), async (req, res, next) => {
  try {
    const requestId = paramId(req.params.id);
    if (!requestId) return next(new AppError("VALIDATION_ERROR", "Request id required", 400));
    const data = await deleteRequest(requestId, req.resource!.collectionId);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

export { collectionByIdRouter };
