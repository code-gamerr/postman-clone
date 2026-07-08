import swaggerUi from "swagger-ui-express";

export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "Postman Platform API",
    version: "0.1.0",
    description: "Spec-compliant API testing platform backend",
  },
  servers: [{ url: "/api/v1" }],
  paths: {
    "/health": { get: { summary: "Health check" } },
    "/auth/register": { post: { summary: "Register user" } },
    "/auth/login": { post: { summary: "Login" } },
    "/workspaces": { get: { summary: "List workspaces" }, post: { summary: "Create workspace" } },
    "/execute": { post: { summary: "Execute HTTP request" } },
    "/history": { get: { summary: "List execution history" } },
    "/collections/{id}/run": { post: { summary: "Run collection" } },
  },
};

export const swaggerUiHandler = swaggerUi.setup(openApiSpec);
export const swaggerUiServe = swaggerUi.serve;
