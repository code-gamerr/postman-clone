import { createHmac } from "node:crypto";
import { logger } from "../db/logger.js";
import { WebhookDelivery } from "../models/Collaboration.js";
import { decryptSecret, isEncryptedPayload } from "../common/crypto.js";

export async function deliverWebhook(job: {
  deliveryId: string;
  url: string;
  payload: Record<string, unknown>;
  secretEncrypted: unknown;
}) {
  const body = JSON.stringify(job.payload);
  const secret = isEncryptedPayload(job.secretEncrypted)
    ? decryptSecret(job.secretEncrypted)
    : String(job.secretEncrypted);
  const signature = createHmac("sha256", secret).update(body).digest("hex");

  try {
    const response = await fetch(job.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Signature": `sha256=${signature}`,
      },
      body,
      signal: AbortSignal.timeout(10000),
    });

    const status = response.ok ? "delivered" : "failed";
    await WebhookDelivery.updateOne(
      { _id: job.deliveryId },
      { status, $inc: { attempts: 1 }, lastAttemptAt: new Date() },
    );

    if (!response.ok) throw new Error(`Webhook returned ${response.status}`);
    return { delivered: true };
  } catch (err) {
    logger.error({ err, deliveryId: job.deliveryId }, "Webhook delivery failed");
    await WebhookDelivery.updateOne(
      { _id: job.deliveryId },
      { status: "failed", $inc: { attempts: 1 }, lastAttemptAt: new Date() },
    );
    throw err;
  }
}
