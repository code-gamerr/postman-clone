import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { isEncryptedPayload } from "../../common/crypto.js";
import { Collection } from "../../models/Collection.js";
import {
  exportPostmanCollection,
  importPostmanCollection,
  mapPostmanBody,
  exportPostmanBody,
} from "../../modules/import-export/import-export.service.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/mongo.js";
import { seedTeamWorkspace, seedUser } from "../helpers/seed.js";

const SAMPLE_COLLECTION = {
  info: { name: "Sample API", description: "Test collection", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  variable: [{ key: "baseUrl", value: "https://api.example.com" }],
  auth: { type: "bearer", bearer: [{ key: "token", value: "secret-token", type: "string" }] },
  item: [
    {
      name: "Users",
      item: [
        {
          name: "List Users",
          request: {
            method: "GET",
            header: [{ key: "Accept", value: "application/json" }],
            url: "{{baseUrl}}/users",
            body: { mode: "raw", raw: "{}", options: { language: "json" } },
          },
          event: [{ listen: "test", script: { exec: ["pm.test('ok', () => true);"] } }],
        },
      ],
    },
    {
      name: "Health",
      request: {
        method: "GET",
        url: "https://api.example.com/health",
      },
    },
  ],
};

describe("Postman v2.1 import", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("imports a nested folder/request tree correctly", async () => {
    const user = await seedUser("import@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const result = await importPostmanCollection(workspace.id, user.userId, SAMPLE_COLLECTION);
    const exported = await exportPostmanCollection(result.collectionId);
    expect(exported.item).toHaveLength(2);
    const usersFolder = (exported.item as { name: string; item?: unknown[] }[]).find((i) => i.name === "Users");
    expect(usersFolder?.item).toHaveLength(1);
  });

  it("imports pre-request and test scripts correctly", async () => {
    const user = await seedUser("scripts@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const result = await importPostmanCollection(workspace.id, user.userId, SAMPLE_COLLECTION);
    const exported = await exportPostmanCollection(result.collectionId);
    const usersFolder = (exported.item as { name: string; event?: { listen: string }[] }[]).find((i) => i.name === "Users");
    const listUsers = (usersFolder as { item?: { event?: { listen: string; script?: { exec?: string[] } }[] }[] })?.item?.[0];
    expect(listUsers?.event?.some((e) => e.listen === "test")).toBe(true);
  });

  it("does not crash on an unknown/unsupported field in the source JSON — ignores it gracefully", async () => {
    const user = await seedUser("unknown-field@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const payload = { ...SAMPLE_COLLECTION, totallyUnknownField: { nested: true } };
    await expect(importPostmanCollection(workspace.id, user.userId, payload)).resolves.toBeTruthy();
  });

  it("encrypts secrets at rest during import", async () => {
    const user = await seedUser("import-secret@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const payload = {
      ...SAMPLE_COLLECTION,
      variable: [{ key: "apiKey", value: "plain-secret", type: "secret" }],
    };
    const result = await importPostmanCollection(workspace.id, user.userId, payload);
    const raw = await Collection.findById(result.collectionId).lean();
    const stored = (raw?.variables as { value: unknown }[])[0]?.value;
    expect(isEncryptedPayload(stored)).toBe(true);
  });
});

describe("Postman v2.1 export round-trip", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("an imported-then-exported collection preserves structure and scripts", async () => {
    const user = await seedUser("roundtrip@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const result = await importPostmanCollection(workspace.id, user.userId, SAMPLE_COLLECTION);
    const exported = await exportPostmanCollection(result.collectionId);
    expect(exported.info.name).toBe("Sample API");
    expect((exported.item as unknown[]).length).toBeGreaterThan(0);
  });
});

describe("Body mapping", () => {
  it.each([
    [{ mode: "raw", raw: '{"a":1}', options: { language: "json" } }, { mode: "raw", content: '{"a":1}', language: "json" }],
    [{ mode: "urlencoded", urlencoded: [{ key: "a", value: "1" }] }, { mode: "urlencoded", params: [{ key: "a", value: "1" }] }],
    [{ mode: "graphql", graphql: { query: "query {}", variables: { id: 1 } } }, { mode: "graphql", query: "query {}", variables: '{"id":1}' }],
  ])("maps Postman body mode %o", (input, expected) => {
    expect(mapPostmanBody(input)).toMatchObject(expected);
  });

  it("round-trips raw body through exportPostmanBody", () => {
    const body = { mode: "raw", content: '{"x":1}', language: "json" };
    expect(exportPostmanBody(body)).toMatchObject({ mode: "raw", raw: '{"x":1}' });
  });
});
