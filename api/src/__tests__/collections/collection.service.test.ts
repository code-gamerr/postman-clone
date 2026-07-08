import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { Folder } from "../../models/Folder.js";
import { Request } from "../../models/Request.js";
import {
  createFolder,
  createRequest,
  deleteCollection,
  deleteFolder,
  getCollection,
  listCollectionTree,
  updateFolder,
} from "../../modules/collections/collection.service.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/mongo.js";
import { seedCollection, seedTeamWorkspace, seedUser } from "../helpers/seed.js";
import { otherWorkspaceId } from "../helpers/seed.js";

describe("Folder tree integrity", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("rejects setting a folder as its own parent", async () => {
    const user = await seedUser("folder-self@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    const folder = await createFolder(collection.id, { name: "A" });
    await expect(updateFolder(folder.id, collection.id, { parentFolderId: folder.id })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("rejects setting a folder's parent to one of its own descendants (cycle detection)", async () => {
    const user = await seedUser("folder-cycle@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    const parent = await createFolder(collection.id, { name: "Parent" });
    const child = await createFolder(collection.id, { name: "Child", parentFolderId: parent.id });
    await expect(updateFolder(parent.id, collection.id, { parentFolderId: child.id })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: expect.stringContaining("descendant"),
    });
  });

  it("cascades delete to all nested sub-folders and requests", async () => {
    const user = await seedUser("folder-cascade@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    const parent = await createFolder(collection.id, { name: "Parent" });
    const child = await createFolder(collection.id, { name: "Child", parentFolderId: parent.id });
    await createRequest(collection.id, { name: "Req", method: "GET", url: "", folderId: child.id });
    await deleteFolder(parent.id, collection.id);
    expect(await Folder.countDocuments({ collectionId: collection.id })).toBe(0);
    expect(await Request.countDocuments({ collectionId: collection.id })).toBe(0);
  });
});

describe("Cross-workspace isolation", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("returns 404 when requesting a collection ID from another workspace context", async () => {
    const user = await seedUser("col-iso@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    const { updateCollection } = await import("../../modules/collections/collection.service.js");
    await expect(updateCollection(user.userId, otherWorkspaceId(), collection.id, { name: "Hack" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("Collection deletion", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("cascades delete to folders and requests", async () => {
    const user = await seedUser("col-del@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    const folder = await createFolder(collection.id, { name: "F" });
    await createRequest(collection.id, { name: "R", method: "GET", url: "", folderId: folder.id });
    await deleteCollection(user.userId, workspace.id, collection.id);
    expect(await Folder.countDocuments({ collectionId: collection.id })).toBe(0);
    expect(await Request.countDocuments({ collectionId: collection.id })).toBe(0);
    await expect(getCollection(collection.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("Ordering", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("reorders correctly via float order values without renumbering siblings", async () => {
    const user = await seedUser("order@example.com");
    const workspace = await seedTeamWorkspace(user.userId);
    const collection = await seedCollection(user.userId, workspace.id);
    const a = await createRequest(collection.id, { name: "A", method: "GET", url: "", order: 1.1 });
    const b = await createRequest(collection.id, { name: "B", method: "GET", url: "", order: 1.2 });
    const tree = await listCollectionTree(collection.id);
    const ids = tree.requests.map((r) => r.id);
    expect(ids.indexOf(a.id)).toBeLessThan(ids.indexOf(b.id));
  });
});
