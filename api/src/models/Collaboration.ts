import { Schema, model, Types } from "mongoose";

export const Comment = model(
  "Comment",
  new Schema(
    {
      targetType: { type: String, enum: ["request", "folder", "collection"], required: true },
      targetId: { type: Types.ObjectId, required: true, index: true },
      workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
      authorId: { type: Types.ObjectId, ref: "User", required: true },
      body: { type: String, required: true },
      mentions: [{ type: Types.ObjectId, ref: "User" }],
      parentCommentId: { type: Types.ObjectId, ref: "Comment", default: null },
    },
    { timestamps: true },
  ),
);

export const CollectionVersion = model(
  "CollectionVersion",
  new Schema(
    {
      collectionId: { type: Types.ObjectId, ref: "Collection", required: true, index: true },
      snapshot: { type: Schema.Types.Mixed, required: true },
      createdBy: { type: Types.ObjectId, ref: "User", required: true },
      message: { type: String, default: null },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
  ),
);

export const Proposal = model(
  "Proposal",
  new Schema(
    {
      collectionId: { type: Types.ObjectId, ref: "Collection", required: true, index: true },
      sourceSnapshot: { type: Schema.Types.Mixed, required: true },
      targetVersionId: { type: Types.ObjectId, ref: "CollectionVersion", required: true },
      authorId: { type: Types.ObjectId, ref: "User", required: true },
      status: { type: String, enum: ["open", "merged", "rejected"], default: "open" },
      reviewComments: [{ type: Types.ObjectId, ref: "Comment" }],
    },
    { timestamps: true },
  ),
);

export const ShareLink = model(
  "ShareLink",
  new Schema(
    {
      collectionId: { type: Types.ObjectId, ref: "Collection", required: true, index: true },
      tokenHash: { type: String, required: true, unique: true },
      expiresAt: { type: Date, default: null },
      passwordHash: { type: String, default: null },
    },
    { timestamps: true },
  ),
);

export const Notification = model(
  "Notification",
  new Schema(
    {
      userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
      type: { type: String, required: true },
      payload: { type: Schema.Types.Mixed, default: {} },
      read: { type: Boolean, default: false, index: true },
    },
    { timestamps: true },
  ),
);

export const WebhookSubscription = model(
  "WebhookSubscription",
  new Schema(
    {
      workspaceId: { type: Types.ObjectId, ref: "Workspace", required: true, index: true },
      url: { type: String, required: true },
      eventTypes: [String],
      secretHash: { type: String, required: true },
    },
    { timestamps: true },
  ),
);

export const WebhookDelivery = model(
  "WebhookDelivery",
  new Schema(
    {
      subscriptionId: { type: Types.ObjectId, ref: "WebhookSubscription", required: true, index: true },
      eventType: String,
      payload: Schema.Types.Mixed,
      attempts: { type: Number, default: 0 },
      status: { type: String, enum: ["pending", "delivered", "failed"], default: "pending" },
      lastAttemptAt: { type: Date, default: null },
    },
    { timestamps: true },
  ),
);
