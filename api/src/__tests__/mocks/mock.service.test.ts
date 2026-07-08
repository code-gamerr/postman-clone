import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { Request } from "../../models/Request.js";
import { createMockServer, handleMockRequest, listMockLogs } from "../../modules/mocks/mock.service.js";
import { createRequest } from "../../modules/collections/collection.service.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/mongo.js";
import { seedCollection, seedTeamWorkspace, seedUser } from "../helpers/seed.js";

describe("Mock path matching", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("matches an exact literal path over a same-shape parameterized path", async () => {
    const user = await seedUser("mock-path@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    await createRequest(collection.id, {
      name: "Param",
      method: "GET",
      url: "http://mock.local/users/:id",
      examples: [{ name: "param", statusCode: 201, body: { type: "param" } }],
    });
    await createRequest(collection.id, {
      name: "Literal",
      method: "GET",
      url: "http://mock.local/users/active",
      examples: [{ name: "literal", statusCode: 200, body: { type: "literal" } }],
    });
    const mock = await createMockServer(collection.id, workspace.id, {});
    const resp = await handleMockRequest(mock.urlToken, "GET", "/users/active", {}, "127.0.0.1");
    expect(resp.status).toBe(200);
    expect(resp.body).toEqual({ type: "literal" });
  });

  it("returns 404 with no crash when no example matches the method+path at all", async () => {
    const user = await seedUser("mock-404@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    const mock = await createMockServer(collection.id, workspace.id, {});
    const resp = await handleMockRequest(mock.urlToken, "DELETE", "/missing", {}, "127.0.0.1");
    expect(resp.status).toBe(404);
    expect(resp.body).toEqual({ error: "No matching mock example" });
  });
});

describe("Mock example selection", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("honors x-mock-response-name when present and valid", async () => {
    const user = await seedUser("mock-name@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    await Request.create({
      collectionId: collection.id,
      name: "Users",
      method: "GET",
      url: "http://mock.local/users",
      examples: [
        { name: "success", statusCode: 200, body: { ok: true } },
        { name: "error", statusCode: 500, body: { ok: false } },
      ],
    });
    const mock = await createMockServer(collection.id, workspace.id, {});
    const resp = await handleMockRequest(mock.urlToken, "GET", "/users", { "x-mock-response-name": "error" }, "1.1.1.1");
    expect(resp.status).toBe(500);
    expect(resp.body).toEqual({ ok: false });
  });

  it("falls back to the first/default example when no selector header is present", async () => {
    const user = await seedUser("mock-default@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    await createRequest(collection.id, {
      name: "Health",
      method: "GET",
      url: "http://mock.local/health",
      examples: [{ name: "ok", statusCode: 200, body: { status: "up" } }],
    });
    const mock = await createMockServer(collection.id, workspace.id, {});
    const resp = await handleMockRequest(mock.urlToken, "GET", "/health", {}, "1.1.1.1");
    expect(resp.body).toEqual({ status: "up" });
  });
});

describe("Call logging", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("records every call to a mock endpoint with method/path/status/timestamp", async () => {
    const user = await seedUser("mock-log@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    await createRequest(collection.id, { name: "Ping", method: "GET", url: "http://mock.local/ping" });
    const mock = await createMockServer(collection.id, workspace.id, {});
    await handleMockRequest(mock.urlToken, "GET", "/ping", {}, "9.9.9.9");
    const logs = await listMockLogs(mock.id);
    expect(logs).toHaveLength(1);
    expect(logs[0]?.method).toBe("GET");
    expect(logs[0]?.path).toBe("/ping");
    expect(logs[0]?.statusCodeReturned).toBe(200);
  });
});

describe("Dynamic variables in mocks", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("re-evaluates a dynamic variable freshly on every call rather than caching it", async () => {
    const user = await seedUser("mock-dyn@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    await createRequest(collection.id, {
      name: "Dyn",
      method: "GET",
      url: "http://mock.local/dyn",
      examples: [{ name: "dyn", statusCode: 200, body: "{{$randomUUID}}" }],
    });
    const mock = await createMockServer(collection.id, workspace.id, {});
    const a = await handleMockRequest(mock.urlToken, "GET", "/dyn", {}, "1.1.1.1");
    const b = await handleMockRequest(mock.urlToken, "GET", "/dyn", {}, "1.1.1.1");
    expect(a.body).not.toBe(b.body);
  });
});
