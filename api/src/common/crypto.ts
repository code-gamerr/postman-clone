import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import { config } from "../config/index.js";

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function hmacSha256(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

const ALGO = "aes-256-gcm";
const IV_LEN = 12;

function deriveKey() {
  return createHash("sha256").update(config.ENCRYPTION_MASTER_KEY).digest();
}

export type EncryptedPayload = {
  ciphertext: string;
  iv: string;
  tag: string;
  keyId: string;
};

export function encryptSecret(plaintext: string): EncryptedPayload {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGO, deriveKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    keyId: config.ENCRYPTION_KEY_ID,
  };
}

export function decryptSecret(payload: EncryptedPayload): string {
  const decipher = createDecipheriv(ALGO, deriveKey(), Buffer.from(payload.iv, "base64"));
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function maskSecret(_value: string) {
  return "••••••";
}

export function isEncryptedPayload(value: unknown): value is EncryptedPayload {
  if (typeof value === "string") {
    try {
      return isEncryptedPayload(JSON.parse(value));
    } catch {
      return false;
    }
  }
  return (
    typeof value === "object" &&
    value !== null &&
    "ciphertext" in value &&
    "iv" in value &&
    "tag" in value
  );
}

const SECRET_AUTH_FIELDS = new Set([
  "password",
  "token",
  "secretKey",
  "clientSecret",
  "authKey",
  "sessionToken",
  "accessToken",
  "refreshToken",
  "value",
]);

export function encryptAuthConfig(auth: Record<string, unknown> | null | undefined) {
  if (!auth) return auth;
  const out = { ...auth };
  for (const [key, val] of Object.entries(out)) {
    if (SECRET_AUTH_FIELDS.has(key) && typeof val === "string" && val.length > 0) {
      out[key] = encryptSecret(val);
    }
  }
  return out;
}

export function maskAuthConfig(auth: Record<string, unknown> | null | undefined, reveal = false) {
  if (!auth || reveal) return auth;
  const out = { ...auth };
  for (const [key, val] of Object.entries(out)) {
    if (SECRET_AUTH_FIELDS.has(key)) {
      if (isEncryptedPayload(val) || typeof val === "string") out[key] = maskSecret("");
    }
  }
  return out;
}

export function decryptAuthConfig(auth: Record<string, unknown> | null | undefined) {
  if (!auth) return auth;
  const out = { ...auth };
  for (const [key, val] of Object.entries(out)) {
    if (isEncryptedPayload(val)) out[key] = decryptSecret(val);
  }
  return out;
}

export const SECRET_MASK = "••••••";

type VariableRow = { key: string; value: string; isSecret?: boolean; description?: string };

export function encryptVariables(variables: VariableRow[]): VariableRow[] {
  return variables.map((v) => {
    if (!v.isSecret || !v.value || v.value === SECRET_MASK) return v;
    if (isEncryptedPayload(v.value)) return v;
    return { ...v, value: JSON.stringify(encryptSecret(v.value)) };
  });
}

export function maskVariables(variables: VariableRow[], reveal = false): VariableRow[] {
  if (reveal) return variables.map((v) => ({ ...v, value: decryptVariableValue(v) }));
  return variables.map((v) => (v.isSecret ? { ...v, value: SECRET_MASK } : v));
}

export function decryptVariableValue(v: VariableRow): string {
  if (!v.isSecret) return v.value;
  if (isEncryptedPayload(v.value)) {
    const payload =
      typeof v.value === "string" ? (JSON.parse(v.value) as EncryptedPayload) : (v.value as EncryptedPayload);
    return decryptSecret(payload);
  }
  return v.value;
}

export function decryptVariables(variables: VariableRow[]): VariableRow[] {
  return variables.map((v) => ({ ...v, value: decryptVariableValue(v) }));
}

/** Merge incoming variables with stored ones, preserving encrypted secrets when client sends the mask. */
export function mergeVariables(incoming: VariableRow[], stored: VariableRow[]): VariableRow[] {
  const storedByKey = new Map(stored.map((v) => [v.key, v]));
  return incoming.map((v) => {
    if (v.isSecret && v.value === SECRET_MASK) {
      const prev = storedByKey.get(v.key);
      return prev ? { ...v, value: prev.value } : v;
    }
    return v;
  });
}
