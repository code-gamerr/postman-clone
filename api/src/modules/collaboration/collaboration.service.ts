import { Types } from "mongoose";
import { randomToken, sha256 } from "../../common/crypto.js";
import { AppError } from "../../common/errors.js";
import { exportPostmanCollection } from "../import-export/import-export.service.js";
import { Collection } from "../../models/Collection.js";
import { CollectionVersion, Comment, Notification, Proposal, ShareLink } from "../../models/Collaboration.js";
import { Folder } from "../../models/Folder.js";
import { Request } from "../../models/Request.js";
import { User } from "../../models/User.js";

export async function listComments(targetType: string, targetId: string) {
  return Comment.find({ targetType, targetId: new Types.ObjectId(targetId) })
    .sort({ createdAt: -1 })
    .lean();
}

export async function createComment(
  userId: string,
  workspaceId: string,
  targetType: string,
  targetId: string,
  body: string,
  parentCommentId?: string,
) {
  const mentionEmails = [
    ...body.matchAll(/@([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g),
  ].map((m) => m[1]!.toLowerCase());

  const mentionedUsers =
    mentionEmails.length > 0
      ? await User.find({ email: { $in: mentionEmails } }).lean()
      : [];

  const mentions = mentionedUsers.map((u) => u._id);

  const comment = await Comment.create({
    targetType,
    targetId: new Types.ObjectId(targetId),
    workspaceId: new Types.ObjectId(workspaceId),
    authorId: new Types.ObjectId(userId),
    body,
    mentions,
    parentCommentId: parentCommentId ? new Types.ObjectId(parentCommentId) : null,
  });

  for (const mentioned of mentionedUsers) {
    if (mentioned._id.toString() === userId) continue;
    await Notification.create({
      userId: mentioned._id,
      type: "comment_mention",
      payload: { commentId: comment._id, authorId: userId },
      read: false,
    });
  }
  return comment;
}

export async function deleteComment(userId: string, commentId: string) {
  const result = await Comment.deleteOne({ _id: new Types.ObjectId(commentId), authorId: new Types.ObjectId(userId) });
  if (result.deletedCount === 0) throw new AppError("NOT_FOUND", "Comment not found", 404);
  return { deleted: true };
}

export async function saveCollectionVersion(collectionId: string, userId: string, message?: string) {
  const snapshot = await exportPostmanCollection(collectionId);
  const version = await CollectionVersion.create({
    collectionId: new Types.ObjectId(collectionId),
    snapshot,
    createdBy: new Types.ObjectId(userId),
    message: message ?? null,
  });
  return version;
}

export async function listCollectionVersions(collectionId: string) {
  return CollectionVersion.find({ collectionId: new Types.ObjectId(collectionId) }).sort({ createdAt: -1 }).lean();
}

export async function restoreCollectionVersion(collectionId: string, versionId: string, userId: string) {
  const version = await CollectionVersion.findOne({
    _id: new Types.ObjectId(versionId),
    collectionId: new Types.ObjectId(collectionId),
  }).lean();
  if (!version) throw new AppError("NOT_FOUND", "Version not found", 404);

  await saveCollectionVersion(collectionId, userId, "Before restore");
  const snap = version.snapshot as { info?: { name?: string; description?: string }; variable?: unknown[]; auth?: unknown };
  await Collection.updateOne(
    { _id: new Types.ObjectId(collectionId) },
    { name: snap.info?.name, description: snap.info?.description, variables: snap.variable ?? [], authConfig: snap.auth },
  );
  await Folder.deleteMany({ collectionId: new Types.ObjectId(collectionId) });
  await Request.deleteMany({ collectionId: new Types.ObjectId(collectionId) });
  return { restored: true, versionId };
}

export async function createProposal(collectionId: string, userId: string, targetVersionId: string) {
  const snapshot = await exportPostmanCollection(collectionId);
  const proposal = await Proposal.create({
    collectionId: new Types.ObjectId(collectionId),
    sourceSnapshot: snapshot,
    targetVersionId: new Types.ObjectId(targetVersionId),
    authorId: new Types.ObjectId(userId),
    status: "open",
  });
  return proposal;
}

export async function mergeProposal(proposalId: string) {
  const proposal = await Proposal.findById(proposalId);
  if (!proposal || proposal.status !== "open") throw new AppError("NOT_FOUND", "Proposal not found", 404);
  proposal.status = "merged";
  await proposal.save();
  await Notification.create({
    userId: proposal.authorId,
    type: "proposal_merged",
    payload: { proposalId },
    read: false,
  });
  return { merged: true };
}

export async function rejectProposal(proposalId: string) {
  const proposal = await Proposal.findById(proposalId);
  if (!proposal || proposal.status !== "open") throw new AppError("NOT_FOUND", "Proposal not found", 404);
  proposal.status = "rejected";
  await proposal.save();
  return { rejected: true };
}

export async function createShareLink(collectionId: string, expiresAt?: string, password?: string) {
  const token = randomToken(24);
  const link = await ShareLink.create({
    collectionId: new Types.ObjectId(collectionId),
    tokenHash: sha256(token),
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    passwordHash: password ? sha256(password) : null,
  });
  return { shareId: link._id.toString(), token, url: `/public/collections/${token}` };
}

export async function searchWorkspace(workspaceId: string, q: string) {
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const [collections, requests] = await Promise.all([
    Collection.find({ workspaceId: new Types.ObjectId(workspaceId), $or: [{ name: regex }, { description: regex }] })
      .limit(20)
      .lean(),
    Request.find({ name: regex }).limit(20).lean(),
  ]);
  return {
    collections: collections.map((c) => ({ id: c._id.toString(), name: c.name, type: "collection" })),
    requests: requests.map((r) => ({ id: r._id.toString(), name: r.name, url: r.url, type: "request" })),
  };
}

export async function listNotifications(userId: string) {
  return Notification.find({ userId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).limit(50).lean();
}

export async function markNotificationRead(userId: string, id: string) {
  await Notification.updateOne({ _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) }, { read: true });
  return { read: true };
}
