import { createHash, createHmac, randomBytes } from "node:crypto";
import { AppError } from "../common/errors.js";
import { decryptAuthConfig } from "../common/crypto.js";
import type { ExecutionRequest } from "./types.js";

function sha256Hex(data: string) {
  return createHash("sha256").update(data, "utf8").digest("hex");
}

function hmacSha256(key: Buffer | string, data: string) {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function awsSigningKey(secretKey: string, dateStamp: string, region: string, service: string) {
  const kDate = hmacSha256(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, "aws4_request");
}

function signAwsV4(
  method: string,
  url: string,
  body: string,
  accessKey: string,
  secretKey: string,
  region: string,
  service: string,
  sessionToken?: string,
) {
  const parsed = new URL(url);
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);

  const signedHeadersList = ["host", "x-amz-date"];
  if (sessionToken) signedHeadersList.push("x-amz-security-token");

  const canonicalHeaders =
    [
      `host:${parsed.host}`,
      `x-amz-date:${amzDate}`,
      sessionToken ? `x-amz-security-token:${sessionToken}` : null,
    ]
      .filter(Boolean)
      .join("\n") + "\n";

  const signedHeaders = signedHeadersList.join(";");
  const canonicalRequest = [
    method.toUpperCase(),
    parsed.pathname || "/",
    parsed.search.slice(1),
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, sha256Hex(canonicalRequest)].join("\n");
  const signature = createHmac("sha256", awsSigningKey(secretKey, dateStamp, region, service))
    .update(stringToSign, "utf8")
    .digest("hex");

  const headers: Record<string, string> = {
    "x-amz-date": amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (sessionToken) headers["x-amz-security-token"] = sessionToken;
  return headers;
}

function signHawk(
  method: string,
  url: string,
  authId: string,
  authKey: string,
  algorithm: "sha256" | "sha1" = "sha256",
) {
  const parsed = new URL(url);
  const timestamp = Math.floor(Date.now() / 1000);
  const nonce = randomBytes(6).toString("hex");
  const port = parsed.port || (parsed.protocol === "https:" ? "443" : "80");
  const normalized = `hawk.1.header\n${timestamp}\n${nonce}\n${method.toUpperCase()}\n${parsed.pathname}${parsed.search}\n${parsed.hostname}\n${port}\n\n\n`;
  const mac = createHmac(algorithm, authKey).update(normalized).digest("base64");
  return `Hawk id="${authId}", ts="${timestamp}", nonce="${nonce}", mac="${mac}"`;
}

function requestBodyString(body: Record<string, unknown> | null | undefined): string {
  if (!body || body.mode === "none") return "";
  if (body.mode === "raw" && typeof body.content === "string") return body.content;
  if (body.mode === "urlencoded" && Array.isArray(body.params)) {
    return (body.params as { key: string; value: string; enabled?: boolean }[])
      .filter((p) => p.enabled !== false)
      .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
      .join("&");
  }
  return JSON.stringify(body);
}

function buildUrl(req: ExecutionRequest): string {
  const base = req.url;
  const enabledParams = req.params.filter((p) => p.enabled);
  if (!enabledParams.length) return base;
  const sep = base.includes("?") ? "&" : "?";
  const qs = enabledParams.map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`).join("&");
  return `${base}${sep}${qs}`;
}

const UNSUPPORTED = new Set(["oauth2", "digest", "ntlm"]);

export function applyAuth(req: ExecutionRequest): ExecutionRequest {
  const auth = decryptAuthConfig(req.authConfig as Record<string, unknown> | null | undefined) as
    | Record<string, unknown>
    | null
    | undefined;
  if (!auth?.type || auth.type === "noauth") return req;

  if (typeof auth.type !== "string") {
    throw new AppError("VALIDATION_ERROR", "Invalid auth configuration", 422);
  }

  if (UNSUPPORTED.has(auth.type)) {
    throw new AppError(
      "VALIDATION_ERROR",
      `Auth type '${auth.type}' is not yet supported for execution. Configure basic, bearer, apikey, awsv4, or hawk instead.`,
      422,
    );
  }

  const headers = [...req.headers.filter((h) => h.enabled)];
  const params = [...req.params.filter((p) => p.enabled)];

  switch (auth.type) {
    case "basic": {
      const { username, password } = auth as { username: string; password: string };
      const token = Buffer.from(`${username}:${password}`).toString("base64");
      headers.push({ key: "Authorization", value: `Basic ${token}`, enabled: true });
      break;
    }
    case "bearer": {
      const { token } = auth as { token: string };
      headers.push({ key: "Authorization", value: `Bearer ${token}`, enabled: true });
      break;
    }
    case "apikey": {
      const { key, value, in: location } = auth as { key: string; value: string; in: string };
      if (location === "header") headers.push({ key, value, enabled: true });
      else params.push({ key, value, enabled: true });
      break;
    }
    case "awsv4": {
      const { accessKey, secretKey, sessionToken, region, service } = auth as {
        accessKey: string;
        secretKey: string;
        sessionToken?: string;
        region: string;
        service: string;
      };
      const url = buildUrl({ ...req, params });
      const body = requestBodyString(req.body);
      const signed = signAwsV4(req.method, url, body, accessKey, secretKey, region, service, sessionToken);
      for (const [key, value] of Object.entries(signed)) {
        headers.push({ key, value, enabled: true });
      }
      break;
    }
    case "hawk": {
      const { authId, authKey, algorithm } = auth as {
        authId: string;
        authKey: string;
        algorithm?: "sha256" | "sha1";
      };
      const url = buildUrl({ ...req, params });
      const header = signHawk(req.method, url, authId, authKey, algorithm ?? "sha256");
      headers.push({ key: "Authorization", value: header, enabled: true });
      break;
    }
    default:
      throw new AppError("VALIDATION_ERROR", `Unknown auth type '${auth.type}'`, 422);
  }

  return { ...req, headers, params };
}
