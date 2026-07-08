import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import type { Request } from "express";
import { config } from "./config/index.js";
import { notFound } from "./common/errors.js";
import { correlationIdMiddleware, errorHandler } from "./common/middleware/errorHandler.js";
import { idempotencyMiddleware } from "./common/middleware/idempotency.js";
import { rateLimitMiddleware } from "./common/middleware/rateLimit.js";
import { logger } from "./db/logger.js";
import { healthRouter } from "./routes/health.js";
import { registry } from "./routes/metrics.js";
import { swaggerUiHandler, swaggerUiServe } from "./routes/docs.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import {
  collectionByIdRouter,
  collectionsRouter,
  foldersRouter,
  requestsRouter,
} from "./modules/collections/collection.routes.js";
import { environmentByIdRouter, environmentsRouter } from "./modules/environments/environment.routes.js";
import { invitesRouter, workspacesRouter } from "./modules/workspaces/workspace.routes.js";
import { executeRouter, historyRouter, runsRouter } from "./modules/execute/execute.routes.js";
import { importExportRouter } from "./modules/import-export/import-export.routes.js";
import { mockPublicRouter, mocksApiRouter } from "./modules/mocks/mock.routes.js";
import { monitorsApiRouter } from "./modules/monitors/monitor.routes.js";
import {
  collaborationRouter,
  notificationsRouter,
  searchRouter,
  webhooksRouter,
} from "./modules/collaboration/collaboration.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "2mb" }));
  app.use(correlationIdMiddleware);
  app.use(pinoHttp({ logger, customProps: (req: Request) => ({ requestId: req.requestId }) }));
  app.use(idempotencyMiddleware);

  app.get("/", (_req, res) => {
    res.json({ name: "Postman Platform API", version: "0.1.0", docs: "/docs", api: "/api/v1" });
  });
  app.use("/docs", ...swaggerUiServe, swaggerUiHandler);
  app.get("/metrics", async (_req, res) => {
    res.set("Content-Type", registry.contentType);
    res.end(await registry.metrics());
  });
  app.use("/mock", mockPublicRouter);

  app.use("/api/v1", rateLimitMiddleware);
  app.use("/api/v1", healthRouter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/workspaces", workspacesRouter);
  app.use("/api/v1/workspaces", collectionsRouter);
  app.use("/api/v1/workspaces", environmentsRouter);
  app.use("/api/v1/workspaces", searchRouter);
  app.use("/api/v1/workspaces", webhooksRouter);
  app.use("/api/v1/collections", collectionByIdRouter);
  app.use("/api/v1/collections", runsRouter);
  app.use("/api/v1/collections", mocksApiRouter);
  app.use("/api/v1/collections", monitorsApiRouter);
  app.use("/api/v1/collections", collaborationRouter);
  app.use("/api/v1/folders", foldersRouter);
  app.use("/api/v1/requests", requestsRouter);
  app.use("/api/v1/environments", environmentByIdRouter);
  app.use("/api/v1/invites", invitesRouter);
  app.use("/api/v1/execute", executeRouter);
  app.use("/api/v1", historyRouter);
  app.use("/api/v1", importExportRouter);
  app.use("/api/v1", runsRouter);
  app.use("/api/v1", mocksApiRouter);
  app.use("/api/v1", monitorsApiRouter);
  app.use("/api/v1", collaborationRouter);
  app.use("/api/v1/notifications", notificationsRouter);
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1", webhooksRouter);

  app.use((_req, _res, next) => next(notFound()));
  app.use(errorHandler);
  return app;
}
