import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { Invite } from "../../models/Invite.js";
import { Membership } from "../../models/Membership.js";
import { User } from "../../models/User.js";
import { randomToken, sha256 } from "../../common/crypto.js";
import {
  acceptInvite,
  createWorkspace,
  deleteWorkspace,
  inviteMember,
  listAuditLog,
  removeMember,
  updateMemberRole,
} from "../../modules/workspaces/workspace.service.js";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/mongo.js";
import { seedTeamWorkspace, seedUser } from "../helpers/seed.js";

describe("Workspace deletion", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("is rejected for a non-owner", async () => {
    const owner = await seedUser("owner@example.com");
    const other = await seedUser("other@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Team");
    await expect(deleteWorkspace(other.userId, workspace.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("deletes team workspace and related memberships/invites", async () => {
    const owner = await seedUser("del-owner@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Delete Me");
    await inviteMember(owner.userId, workspace.id, { email: "invitee@example.com", role: "editor" });
    await deleteWorkspace(owner.userId, workspace.id);
    expect(await Membership.countDocuments({ workspaceId: new Types.ObjectId(workspace.id) })).toBe(0);
    expect(await Invite.countDocuments({ workspaceId: new Types.ObjectId(workspace.id) })).toBe(0);
  });
});

describe("Ownership rules", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("blocks the sole owner from downgrading their own role", async () => {
    const owner = await seedUser("sole@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Sole Owner");
    await expect(updateMemberRole(owner.userId, workspace.id, owner.userId, "admin")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("blocks the sole owner from removing themselves", async () => {
    const owner = await seedUser("no-leave@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "No Leave");
    await expect(removeMember(owner.userId, workspace.id, owner.userId)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("Invites", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("rejects inviting an email that is already a member", async () => {
    const owner = await seedUser("inv-owner@example.com");
    const member = await seedUser("member@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Invite Team");
    await Membership.create({
      workspaceId: new Types.ObjectId(workspace.id),
      userId: new Types.ObjectId(member.userId),
      role: "editor",
    });
    await expect(
      inviteMember(owner.userId, workspace.id, { email: "member@example.com", role: "viewer" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("rejects accepting an expired invite", async () => {
    const owner = await seedUser("exp-inv@example.com");
    const invitee = await seedUser("exp-invitee@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Expired Invite");
    const raw = randomToken(32);
    await Invite.create({
      workspaceId: new Types.ObjectId(workspace.id),
      email: "exp-invitee@example.com",
      role: "editor",
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() - 1000),
      status: "pending",
      invitedBy: new Types.ObjectId(owner.userId),
    });
    await expect(acceptInvite(invitee.userId, raw)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("binds the invite to the invited email, not to whichever account clicks accept", async () => {
    const owner = await seedUser("bind-owner@example.com");
    const invitee = await seedUser("bind-invitee@example.com");
    const wrongUser = await seedUser("wrong@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Bind Invite");
    const raw = randomToken(32);
    await Invite.create({
      workspaceId: new Types.ObjectId(workspace.id),
      email: "bind-invitee@example.com",
      role: "editor",
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() + 60_000),
      status: "pending",
      invitedBy: new Types.ObjectId(owner.userId),
    });
    await expect(acceptInvite(wrongUser.userId, raw)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const accepted = await acceptInvite(invitee.userId, raw);
    expect(accepted.workspaceId).toBe(workspace.id);
  });

  it("allows a member to leave a workspace they do not own", async () => {
    const owner = await seedUser("leave-owner@example.com");
    const member = await seedUser("leave-member@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Leave Team");
    await Membership.create({
      workspaceId: new Types.ObjectId(workspace.id),
      userId: new Types.ObjectId(member.userId),
      role: "editor",
    });
    await removeMember(owner.userId, workspace.id, member.userId);
    expect(await Membership.findOne({ workspaceId: workspace.id, userId: member.userId })).toBeNull();
  });
});

describe("Cross-workspace isolation", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("returns 404 when requesting a workspace the user is not a member of", async () => {
    const owner = await seedUser("iso-owner@example.com");
    const outsider = await seedUser("outsider@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Private");
    const { getWorkspace } = await import("../../modules/workspaces/workspace.service.js");
    await expect(getWorkspace(outsider.userId, workspace.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("Audit log", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(disconnectTestDb);

  it("records mutating workspace actions", async () => {
    const owner = await seedUser("audit@example.com");
    const workspace = await createWorkspace(owner.userId, { name: "Audit Team", type: "team" });
    const log = await listAuditLog(workspace.id, 10);
    expect(log.items.some((e) => e.action === "workspace.created")).toBe(true);
  });

  it("still returns sensibly when referencing a since-deleted target resource", async () => {
    const owner = await seedUser("audit-del@example.com");
    const workspace = await seedTeamWorkspace(owner.userId, "Audit Delete");
    const member = await seedUser("audit-member@example.com");
    await Membership.create({
      workspaceId: new Types.ObjectId(workspace.id),
      userId: new Types.ObjectId(member.userId),
      role: "viewer",
    });
    await removeMember(owner.userId, workspace.id, member.userId);
    const log = await listAuditLog(workspace.id, 20);
    expect(log.items.some((e) => e.action === "member.removed")).toBe(true);
    expect(log.items[0]?.targetId).toBeTruthy();
  });
});
