import { Types } from "mongoose";
import { registerVerifiedUser } from "./auth.js";
import { mockRequest } from "./mock-request.js";
import { createWorkspace } from "../../modules/workspaces/workspace.service.js";
import { createCollection } from "../../modules/collections/collection.service.js";
import { createEnvironment } from "../../modules/environments/environment.service.js";

export async function seedUser(email: string, password = "password123", name = "Test User") {
  const registered = await registerVerifiedUser(email, password, name);
  return { userId: registered.userId, email, password, name };
}

export async function seedTeamWorkspace(userId: string, name = "Team Workspace") {
  return createWorkspace(userId, { name, type: "team" });
}

export async function seedCollection(userId: string, workspaceId: string, name = "Test Collection") {
  return createCollection(userId, workspaceId, { name });
}

export async function seedEnvironment(userId: string, workspaceId: string, name = "Dev") {
  return createEnvironment(userId, workspaceId, { name, variables: [] });
}

export function otherWorkspaceId() {
  return new Types.ObjectId().toString();
}
