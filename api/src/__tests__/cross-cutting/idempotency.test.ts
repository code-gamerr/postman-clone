import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";
import { idempotencyMiddleware } from "../../common/middleware/idempotency.js";
import { closeTestRedis, getTestRedis, resetTestRedis } from "../helpers/redis.js";

vi.mock("../../db/redis.js", () => ({
  getRedis: () => getTestRedis(),
}));

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use(idempotencyMiddleware);
  app.post("/echo", (req, res) => {
    res.status(201).json({ body: req.body, nonce: Math.random() });
  });
  return app;
}

describe("Idempotency", () => {
  beforeEach(async () => {
    await resetTestRedis();
  });

  afterEach(async () => {
    await closeTestRedis();
  });

  it("replays the stored response for a repeated Idempotency-Key with an identical request body", async () => {
    const app = buildApp();
    const payload = { hello: "world" };
    const first = await request(app).post("/echo").set("Idempotency-Key", "key-1").send(payload);
    const second = await request(app).post("/echo").set("Idempotency-Key", "key-1").send(payload);
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body).toEqual(first.body);
  });

  it("does not apply idempotency when the header is missing", async () => {
    const app = buildApp();
    const first = await request(app).post("/echo").send({ a: 1 });
    const second = await request(app).post("/echo").send({ a: 1 });
    expect(first.body.nonce).not.toBe(second.body.nonce);
  });

  it("does not cache GET requests", async () => {
    const app = express();
    app.use(idempotencyMiddleware);
    app.get("/ping", (_req, res) => res.json({ n: Math.random() }));
    const first = await request(app).get("/ping").set("Idempotency-Key", "get-key");
    const second = await request(app).get("/ping").set("Idempotency-Key", "get-key");
    expect(first.body.n).not.toBe(second.body.n);
  });
});
