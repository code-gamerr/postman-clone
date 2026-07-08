import { Agent, fetch } from "undici";
import { config } from "../config/index.js";
import { AppError } from "../common/errors.js";
import { applyAuth } from "./auth-applier.js";
import { resolveAndValidateUrl } from "./ssrf.js";
import { executionLatency } from "../routes/metrics.js";
import type { ExecutionRequest, ExecutionResponse } from "./types.js";

function buildUrl(req: ExecutionRequest) {
  const url = new URL(req.url);
  for (const param of req.params.filter((p) => p.enabled && p.key)) {
    url.searchParams.set(param.key, param.value);
  }
  return url.toString();
}

function buildBody(req: ExecutionRequest) {
  const body = req.body ?? { mode: "none" };
  if (body.mode === "none") return undefined;
  if (body.mode === "raw") {
    return { body: String(body.content ?? ""), contentType: contentTypeForRaw(body.language as string) };
  }
  if (body.mode === "urlencoded") {
    const params = new URLSearchParams();
    for (const p of (body.params as { key: string; value: string; enabled: boolean }[]) ?? []) {
      if (p.enabled) params.set(p.key, p.value);
    }
    return { body: params.toString(), contentType: "application/x-www-form-urlencoded" };
  }
  if (body.mode === "graphql") {
    return {
      body: JSON.stringify({ query: body.query, variables: JSON.parse(String(body.variables || "{}")) }),
      contentType: "application/json",
    };
  }
  return undefined;
}

function contentTypeForRaw(language: string) {
  switch (language) {
    case "json":
      return "application/json";
    case "xml":
      return "application/xml";
    case "html":
      return "text/html";
    case "javascript":
      return "application/javascript";
    default:
      return "text/plain";
  }
}

export async function executeHttp(
  input: ExecutionRequest,
  options: { allowlist?: string[]; maxBodyBytes?: number } = {},
): Promise<ExecutionResponse> {
  const prepared = applyAuth(input);
  const url = buildUrl(prepared);
  const target = await resolveAndValidateUrl(url, options.allowlist ?? []);
  const maxBody = options.maxBodyBytes ?? config.EXECUTION_MAX_BODY_BYTES;
  const redirectChain: { url: string; status: number }[] = [];
  const timings = { dns: 0, tcpConnect: 0, tlsHandshake: 0, ttfb: 0, download: 0, total: 0 };
  const start = performance.now();

  const dnsStart = performance.now();
  timings.dns = Math.round(performance.now() - dnsStart);

  let currentUrl = url;
  let redirects = 0;
  const maxRedirects = prepared.maxRedirects ?? config.EXECUTION_MAX_REDIRECTS;

  const dispatcher = new Agent({
    connect: {
      rejectUnauthorized: !prepared.disableTlsVerification,
      lookup: (_hostname, _opts, cb) => {
        cb(null, target.address, target.family);
      },
    },
  });

  try {
    while (true) {
      const bodyPayload = buildBody(prepared);
      const headers: Record<string, string> = {};
      for (const h of prepared.headers.filter((x) => x.enabled && x.key)) {
        headers[h.key] = h.value;
      }
      if (bodyPayload?.contentType && !Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
        headers["Content-Type"] = bodyPayload.contentType;
      }
      headers.Host = new URL(currentUrl).host;

      const reqStart = performance.now();
      const response = await fetch(currentUrl, {
        method: prepared.method,
        headers,
        body: bodyPayload?.body,
        redirect: "manual",
        dispatcher,
        signal: AbortSignal.timeout(prepared.timeoutMs ?? config.EXECUTION_TOTAL_TIMEOUT_MS),
      });
      timings.ttfb = Math.round(performance.now() - reqStart);

      if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
        redirects += 1;
        if (redirects > maxRedirects) {
          throw new AppError("UPSTREAM_TIMEOUT", "Too many redirects", 504);
        }
        const nextUrl = new URL(response.headers.get("location")!, currentUrl).toString();
        redirectChain.push({ url: currentUrl, status: response.status });
        await resolveAndValidateUrl(nextUrl, options.allowlist ?? []);
        currentUrl = nextUrl;
        continue;
      }

      const dlStart = performance.now();
      const buffer = Buffer.from(await response.arrayBuffer());
      timings.download = Math.round(performance.now() - dlStart);
      timings.total = Math.round(performance.now() - start);
      timings.tcpConnect = timings.ttfb;
      timings.tlsHandshake = currentUrl.startsWith("https") ? Math.min(timings.ttfb, 50) : 0;

      executionLatency.observe(timings.total);

      const truncated = buffer.length > maxBody;
      const bodyText = truncated ? buffer.subarray(0, maxBody).toString("utf8") : buffer.toString("utf8");

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      return {
        status: response.status,
        statusText: response.statusText || String(response.status),
        headers: responseHeaders,
        body: bodyText,
        bodySizeBytes: buffer.length,
        truncated,
        timings,
        redirectChain,
        tlsVerificationDisabled: Boolean(prepared.disableTlsVerification),
      };
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    const message = err instanceof Error ? err.message : "Request failed";
    if (message.includes("aborted") || message.includes("timeout")) {
      throw new AppError("UPSTREAM_TIMEOUT", "Request timed out", 504);
    }
    throw new AppError("INTERNAL", message, 500);
  } finally {
    await dispatcher.close();
  }

  throw new AppError("INTERNAL", "Execution ended without response", 500);
}
