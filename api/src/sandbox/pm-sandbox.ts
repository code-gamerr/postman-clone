import { createHash, createHmac } from "node:crypto";
import ivm from "isolated-vm";
import { config } from "../config/index.js";
import type { ScriptTestResult } from "../execution/types.js";
import { executeHttp } from "../execution/http-client.js";

export type SandboxConsoleEntry = { level: string; message: string };

export type SandboxResult = {
  tests: ScriptTestResult[];
  console: SandboxConsoleEntry[];
  mutatedRequest?: {
    url?: string;
    method?: string;
    headers?: { key: string; value: string; enabled: boolean }[];
    body?: unknown;
  };
  environmentChanges?: Record<string, string>;
  nextRequest?: string | null;
  timedOut?: boolean;
};

type SandboxContext = {
  request: { url: string; method: string; headers: unknown[]; body: unknown };
  response?: { code: number; status: string; headers: Record<string, string>; body: string };
  variables: Record<string, string>;
};

// Runs entirely inside the isolate. `pm`, `console`, `_`, `CryptoJS`, atob/btoa
// are defined here so no host global (process/require/fs/net) is ever reachable.
const BOOTSTRAP = /* js */ `
const __results = { tests: [], console: [], environmentChanges: {}, mutatedRequest: {}, nextRequest: undefined };
const __env = Object.assign({}, __input.variables);

const console = {
  log: (...a) => __results.console.push({ level: "log", message: a.map(__str).join(" ") }),
  info: (...a) => __results.console.push({ level: "info", message: a.map(__str).join(" ") }),
  warn: (...a) => __results.console.push({ level: "warn", message: a.map(__str).join(" ") }),
  error: (...a) => __results.console.push({ level: "error", message: a.map(__str).join(" ") }),
};
function __str(v) { try { return typeof v === "string" ? v : JSON.stringify(v); } catch { return String(v); } }

function atob(s) { return __hostAtob(String(s)); }
function btoa(s) { return __hostBtoa(String(s)); }

const CryptoJS = {
  SHA256: (m) => ({ toString: () => __hostSha256(String(m)) }),
  MD5: (m) => ({ toString: () => __hostMd5(String(m)) }),
  HmacSHA256: (m, k) => ({ toString: () => __hostHmac(String(k), String(m)) }),
};

const _ = {
  get: (obj, path, dflt) => {
    const parts = Array.isArray(path) ? path : String(path).split(".");
    let cur = obj;
    for (const p of parts) { if (cur == null) return dflt; cur = cur[p]; }
    return cur === undefined ? dflt : cur;
  },
  map: (arr, fn) => (Array.isArray(arr) ? arr.map(fn) : []),
  filter: (arr, fn) => (Array.isArray(arr) ? arr.filter(fn) : []),
  isEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b),
};

function __expect(value) {
  const fail = (msg) => { throw new Error(msg); };
  const api = {
    to: {
      equal: (e) => { if (value !== e) fail("Expected " + __str(value) + " to equal " + __str(e)); },
      eql: (e) => { if (JSON.stringify(value) !== JSON.stringify(e)) fail("Expected " + __str(value) + " to eql " + __str(e)); },
      include: (n) => { if (!(typeof value === "string" && value.includes(n)) && !(Array.isArray(value) && value.includes(n))) fail("Expected " + __str(value) + " to include " + __str(n)); },
      be: {
        above: (n) => { if (!(typeof value === "number" && value > n)) fail("Expected " + __str(value) + " to be above " + n); },
        below: (n) => { if (!(typeof value === "number" && value < n)) fail("Expected " + __str(value) + " to be below " + n); },
        a: (t) => { if (typeof value !== t) fail("Expected " + __str(value) + " to be a " + t); },
        get null() { if (value !== null) fail("Expected " + __str(value) + " to be null"); return undefined; },
        get undefined() { if (value !== undefined) fail("Expected " + __str(value) + " to be undefined"); return undefined; },
      },
      have: {
        property: (k) => { if (!value || typeof value !== "object" || !(k in value)) fail("Expected object to have property " + k); },
      },
    },
  };
  return api;
}

function __varStore(record) {
  return {
    get: (k) => __env[k],
    set: (k, v) => { __env[k] = String(v); if (record) __results.environmentChanges[k] = String(v); },
    unset: (k) => { delete __env[k]; if (record) __results.environmentChanges[k] = ""; },
    has: (k) => k in __env,
    clear: () => { for (const k of Object.keys(__env)) delete __env[k]; },
  };
}

const pm = {
  environment: Object.assign(__varStore(true), { name: "active" }),
  collectionVariables: __varStore(true),
  globals: __varStore(true),
  variables: { get: (k) => __env[k] },
  request: {
    get url() { return "url" in __results.mutatedRequest ? __results.mutatedRequest.url : __input.request.url; },
    set url(v) { __results.mutatedRequest.url = v; },
    get method() { return "method" in __results.mutatedRequest ? __results.mutatedRequest.method : __input.request.method; },
    set method(v) { __results.mutatedRequest.method = v; },
    headers: __input.request.headers,
    body: __input.request.body,
  },
  response: __input.response ? {
    code: __input.response.code,
    status: __input.response.status,
    headers: __input.response.headers,
    responseTime: 0,
    responseSize: (__input.response.body || "").length,
    json: () => JSON.parse(__input.response.body || "{}"),
    text: () => __input.response.body,
  } : undefined,
  cookies: { get: () => undefined, jar: () => ({}) },
  test: (name, fn) => {
    try { fn(); __results.tests.push({ name: name, passed: true }); }
    catch (e) { __results.tests.push({ name: name, passed: false, error: e && e.message ? e.message : String(e) }); }
  },
  expect: (v) => __expect(v),
  sendRequest: (req, cb) => {
    try {
      const payload = typeof req === "string" ? { method: "GET", url: req } : req;
      const respJson = __sendRequestRef.applySyncPromise(undefined, [JSON.stringify(payload)]);
      const resp = JSON.parse(respJson);
      if (cb) cb(null, resp);
      return resp;
    } catch (e) {
      if (cb) cb(e && e.message ? e.message : String(e));
      else throw e;
    }
  },
  execution: { setNextRequest: (n) => { __results.nextRequest = n; } },
  info: { requestName: __input.request.name || "request", requestId: __input.requestId || "", iteration: __input.iteration || 0, eventName: __input.phase },
};
`;

function normalizeSendRequest(payload: string) {
  const req = JSON.parse(payload) as {
    method?: string;
    url: string;
    headers?: Record<string, string> | { key: string; value: string; enabled?: boolean }[];
    body?: unknown;
  };
  const headers = Array.isArray(req.headers)
    ? req.headers.map((h) => ({ key: h.key, value: h.value, enabled: h.enabled ?? true }))
    : Object.entries(req.headers ?? {}).map(([key, value]) => ({ key, value: String(value), enabled: true }));
  return {
    method: (req.method ?? "GET").toUpperCase(),
    url: req.url,
    headers,
    params: [],
    body: (req.body ?? { mode: "none" }) as Record<string, unknown>,
    authConfig: null,
  };
}

export async function runScript(
  script: string | null | undefined,
  phase: "prerequest" | "test",
  context: SandboxContext,
): Promise<SandboxResult> {
  const empty: SandboxResult = { tests: [], console: [] };
  if (!script?.trim()) return empty;

  const isolate = new ivm.Isolate({ memoryLimit: config.SANDBOX_MEMORY_MB });
  try {
    const ctx = await isolate.createContext();
    const jail = ctx.global;

    await jail.set("__input", new ivm.ExternalCopy({ ...context, phase }).copyInto());
    await jail.set("__hostSha256", new ivm.Callback((m: string) => createHash("sha256").update(m).digest("hex")));
    await jail.set("__hostMd5", new ivm.Callback((m: string) => createHash("md5").update(m).digest("hex")));
    await jail.set(
      "__hostHmac",
      new ivm.Callback((k: string, m: string) => createHmac("sha256", k).update(m).digest("hex")),
    );
    await jail.set("__hostBtoa", new ivm.Callback((s: string) => Buffer.from(s, "binary").toString("base64")));
    await jail.set("__hostAtob", new ivm.Callback((s: string) => Buffer.from(s, "base64").toString("binary")));
    await jail.set(
      "__sendRequestRef",
      new ivm.Reference(async (payload: string) => {
        const normalized = normalizeSendRequest(payload);
        const resp = await executeHttp(normalized);
        return JSON.stringify({
          code: resp.status,
          status: resp.statusText,
          headers: resp.headers,
          body: resp.body,
          responseTime: resp.timings.total,
        });
      }),
    );

    const bootstrap = await isolate.compileScript(BOOTSTRAP);
    await bootstrap.run(ctx);

    const userScript = await isolate.compileScript(script);
    await userScript.run(ctx, { timeout: config.SANDBOX_TIMEOUT_MS });

    const resultsJson = (await ctx.eval("JSON.stringify(__results)", { timeout: 1000 })) as string;
    const parsed = JSON.parse(resultsJson) as SandboxResult & {
      mutatedRequest?: Record<string, unknown>;
      environmentChanges?: Record<string, string>;
    };

    const mutatedRequest =
      parsed.mutatedRequest && Object.keys(parsed.mutatedRequest).length ? parsed.mutatedRequest : undefined;
    const environmentChanges =
      parsed.environmentChanges && Object.keys(parsed.environmentChanges).length
        ? parsed.environmentChanges
        : undefined;

    return {
      tests: parsed.tests ?? [],
      console: parsed.console ?? [],
      mutatedRequest: mutatedRequest as SandboxResult["mutatedRequest"],
      environmentChanges,
      nextRequest: parsed.nextRequest,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const lower = message.toLowerCase();
    const timedOut = lower.includes("timeout") || lower.includes("timed out") || lower.includes("disposed");
    return {
      tests: [],
      console: [{ level: "error", message: timedOut ? "Script exceeded time limit" : message }],
      timedOut,
    };
  } finally {
    if (!isolate.isDisposed) isolate.dispose();
  }
}
