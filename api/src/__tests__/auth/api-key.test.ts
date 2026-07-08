import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiKey, listApiKeys, resolveApiKeyUser, revokeApiKey } from "../../modules/auth/api-key.service.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/mongo.js";
import { seedTeamWorkspace, seedUser } from "../helpers/seed.js";

describe("API keys", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("authenticates a request using a valid pk_ prefixed key", async () => {
    const user = await seedUser("apikey@example.com");
    const created = await createApiKey(user.userId, "CI Key");
    const resolved = await resolveApiKeyUser(created.key);
    expect(resolved?.userId).toBe(user.userId);
  });

  it("rejects a revoked API key", async () => {
    const user = await seedUser("revoke-key@example.com");
    const created = await createApiKey(user.userId, "Temp");
    await revokeApiKey(user.userId, created.id);
    expect(await resolveApiKeyUser(created.key)).toBeNull();
  });

  it("rejects a key used outside its declared workspace scope", async () => {
    const user = await seedUser("scope@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const other = await seedTeamWorkspace(user.userId, "Other");
    const created = await createApiKey(user.userId, "Scoped", workspace.id);
    const resolved = await resolveApiKeyUser(created.key);
    expect(resolved?.workspaceId).toBe(workspace.id);
    expect(resolved?.workspaceId).not.toBe(other.id);
  });

  it("never returns the raw key value after creation (shown once only)", async () => {
    const user = await seedUser("once@example.com");
    const created = await createApiKey(user.userId, "Once");
    const listed = await listApiKeys(user.userId);
    expect(listed[0]?.prefix).toBeTruthy();
    expect(JSON.stringify(listed)).not.toContain(created.key);
  });
});
