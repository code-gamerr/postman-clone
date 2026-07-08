"""Sandboxed pre-request / test script execution via QuickJS."""

from __future__ import annotations

import json
from typing import Any

try:
    import quickjs

    QUICKJS_AVAILABLE = True
except Exception:  # pragma: no cover - native ext may be unavailable on some hosts
    quickjs = None  # type: ignore[assignment]
    QUICKJS_AVAILABLE = False

TIMEOUT_MS = 5000

BOOTSTRAP = r"""
const __results = { tests: [], console: [], environmentChanges: {}, mutatedRequest: {} };
const __env = {};

function __str(v) {
  try { return typeof v === "string" ? v : JSON.stringify(v); } catch { return String(v); }
}

const console = {
  log: (...a) => __results.console.push({ level: "log", message: a.map(__str).join(" ") }),
  warn: (...a) => __results.console.push({ level: "warn", message: a.map(__str).join(" ") }),
  error: (...a) => __results.console.push({ level: "error", message: a.map(__str).join(" ") }),
};

function __varStore(record) {
  return {
    get: (k) => __env[k],
    set: (k, v) => { __env[k] = String(v); if (record) __results.environmentChanges[k] = String(v); },
    unset: (k) => { delete __env[k]; if (record) __results.environmentChanges[k] = ""; },
    has: (k) => k in __env,
    clear: () => { for (const k of Object.keys(__env)) delete __env[k]; },
  };
}

function __expect(value) {
  const fail = (msg) => { throw new Error(msg); };
  return {
    to: {
      equal: (e) => { if (value !== e) fail("Expected " + __str(value) + " to equal " + __str(e)); },
      eql: (e) => { if (JSON.stringify(value) !== JSON.stringify(e)) fail("Expected " + __str(value) + " to eql " + __str(e)); },
      include: (n) => {
        if (!(typeof value === "string" && value.includes(n)) && !(Array.isArray(value) && value.includes(n))) {
          fail("Expected " + __str(value) + " to include " + __str(n));
        }
      },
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
}

function __buildApi(response) {
  const reqHeaders = __input.request.headers || [];
  const api = {
    environment: Object.assign(__varStore(true), { name: "active" }),
    collectionVariables: __varStore(false),
    globals: __varStore(false),
    variables: { get: (k) => __env[k] },
    request: {
      get url() { return "url" in __results.mutatedRequest ? __results.mutatedRequest.url : __input.request.url; },
      set url(v) { __results.mutatedRequest.url = v; },
      get method() { return "method" in __results.mutatedRequest ? __results.mutatedRequest.method : __input.request.method; },
      set method(v) { __results.mutatedRequest.method = v; },
      headers: reqHeaders,
      body: __input.request.body,
    },
    test: (name, fn) => {
      try { fn(); __results.tests.push({ name, passed: true }); }
      catch (e) { __results.tests.push({ name, passed: false, error: e && e.message ? e.message : String(e) }); }
    },
    expect: (v) => __expect(v),
    info: { requestName: __input.request.name || "request", eventName: __input.phase },
  };

  if (response) {
    const resp = {
      code: response.code,
      status: response.code,
      statusText: response.statusText || String(response.code),
      headers: response.headers || {},
      responseTime: response.responseTime || 0,
      responseSize: response.responseSize || 0,
      json: () => JSON.parse(response.body || "{}"),
      text: () => response.body || "",
    };
    api.response = resp;
  }

  return api;
}

function __initContext(payload) {
  __input = payload;
  for (const [k, v] of Object.entries(payload.variables || {})) __env[k] = String(v);
  const pm = __buildApi(payload.response || null);
  const af = pm;
  globalThis.pm = pm;
  globalThis.af = af;
  globalThis.console = console;
}

function __exportResults() {
  return __results;
}

var __input = {};
"""


def run_script(
    script: str | None,
    phase: str,
    *,
    method: str,
    url: str,
    headers: list[dict[str, Any]],
    body: str,
    body_type: str,
    variables: dict[str, str],
    response: dict[str, Any] | None = None,
) -> dict[str, Any]:
    empty: dict[str, Any] = {"tests": [], "console": [], "environmentChanges": {}, "mutatedRequest": {}}
    if not script or not script.strip():
        return empty

    if not QUICKJS_AVAILABLE:
        return {
            "tests": [],
            "console": [
                {"level": "warn", "message": "Script execution unavailable: quickjs runtime not installed on server"}
            ],
            "environmentChanges": {},
            "mutatedRequest": {},
        }

    payload = {
        "phase": phase,
        "variables": variables,
        "request": {
            "name": "request",
            "method": method,
            "url": url,
            "headers": headers,
            "body": body,
            "bodyType": body_type,
        },
        "response": response,
    }

    ctx = quickjs.Context()
    ctx.set_time_limit(TIMEOUT_MS)
    try:
        ctx.eval(BOOTSTRAP)
        ctx.eval(f"__initContext({json.dumps(payload)})")
        ctx.eval(script)
        raw = ctx.eval("JSON.stringify(__exportResults())")
        return json.loads(raw)
    except Exception as exc:
        message = str(exc)
        timed_out = "interrupted" in message.lower() or "timeout" in message.lower()
        return {
            "tests": [],
            "console": [{"level": "error", "message": "Script exceeded time limit" if timed_out else message}],
            "environmentChanges": {},
            "mutatedRequest": {},
        }
