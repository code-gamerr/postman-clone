import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { isEncryptedPayload } from "../../common/crypto.js";
import {
  createEnvironment,
  deleteEnvironment,
  getEnvironment,
  getGlobals,
  updateEnvironment,
} from "../../modules/environments/environment.service.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/mongo.js";
import { otherWorkspaceId, seedEnvironment, seedTeamWorkspace, seedUser } from "../helpers/seed.js";

describe("Secret variable access control", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("masks secret variable values on a normal GET", async () => {
    const user = await seedUser("secret@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const env = await createEnvironment(user.userId, workspace.id, {
      name: "Secrets",
      variables: [{ key: "apiKey", value: "super-secret", isSecret: true }],
    });
    const fetched = await getEnvironment(env.id);
    expect(fetched.variables[0]?.value).toBe("••••••");
  });

  it("allows reveal=true for editors and returns decrypted value", async () => {
    const user = await seedUser("reveal@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const env = await createEnvironment(user.userId, workspace.id, {
      name: "Reveal",
      variables: [{ key: "token", value: "my-token", isSecret: true }],
    });
    const revealed = await getEnvironment(env.id, workspace.id, true);
    expect(revealed.variables[0]?.value).toBe("my-token");
  });
});

describe("Workspace isolation of variables", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("never exposes an environment from another workspace", async () => {
    const user = await seedUser("env-iso@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const env = await seedEnvironment(user.userId, workspace.id);
    await expect(getEnvironment(env.id, otherWorkspaceId())).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("Environment lifecycle", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("auto-creates globals environment per workspace", async () => {
    const user = await seedUser("globals@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const globals = await getGlobals(workspace.id);
    expect(globals.isGlobalScope).toBe(true);
    expect(globals.name).toBe("Globals");
  });

  it("cannot delete globals environment", async () => {
    const user = await seedUser("no-del-globals@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const globals = await getGlobals(workspace.id);
    await expect(deleteEnvironment(user.userId, workspace.id, globals.id)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("encrypts secret variables at rest on create", async () => {
    const user = await seedUser("enc-env@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const env = await createEnvironment(user.userId, workspace.id, {
      name: "Encrypted",
      variables: [{ key: "secret", value: "plain-secret", isSecret: true }],
    });
    const { Environment } = await import("../../models/Environment.js");
    const raw = await Environment.findById(env.id).lean();
    const stored = (raw?.variables as { key: string; value: unknown }[])[0]?.value;
    expect(isEncryptedPayload(stored)).toBe(true);
  });

  it("preserves secrets when client sends mask placeholder on update", async () => {
    const user = await seedUser("merge-env@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const env = await createEnvironment(user.userId, workspace.id, {
      name: "Merge",
      variables: [{ key: "secret", value: "keep-me", isSecret: true }],
    });
    await updateEnvironment(user.userId, workspace.id, env.id, {
      variables: [{ key: "secret", value: "••••••", isSecret: true }],
    });
    const revealed = await getEnvironment(env.id, workspace.id, true);
    expect(revealed.variables[0]?.value).toBe("keep-me");
  });
});
