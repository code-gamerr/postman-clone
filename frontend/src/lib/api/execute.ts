import type { AuthConfig, Collection, CollectionRunResult, KeyValueRow, RunResponse } from "@/types";
import { ARCFLOW_API } from "./config";

export type ExecutePayload = {
  method: string;
  url: string;
  headers: KeyValueRow[];
  query_params: KeyValueRow[];
  body_type: string;
  body: string;
  auth: AuthConfig;
  pre_script?: string;
  test_script?: string;
  variables?: Record<string, string>;
};

export async function executeRequest(payload: ExecutePayload): Promise<RunResponse> {
  const res = await fetch(`${ARCFLOW_API}/v1/requests/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      method: payload.method,
      url: payload.url,
      headers: payload.headers,
      query_params: payload.query_params,
      body_type: payload.body_type,
      body: payload.body,
      auth: {
        type: payload.auth.type,
        token: payload.auth.token ?? "",
        username: payload.auth.username ?? "",
        password: payload.auth.password ?? "",
      },
      pre_script: payload.pre_script,
      test_script: payload.test_script,
      variables: payload.variables,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? "Execution failed");
  }

  const data = await res.json();
  return {
    status: data.status,
    headers: data.headers ?? {},
    body: data.body ?? "",
    time_ms: data.time_ms,
    size: data.size,
    error: data.error,
    history_id: null,
    tests: data.tests ?? [],
    logs: data.logs ?? [],
  };
}

function flattenCollectionRequests(collection: Collection) {
  const items: Array<{
    name: string;
    method: string;
    url: string;
    headers: KeyValueRow[];
    query_params: KeyValueRow[];
    body_type: string;
    body: string;
    auth: AuthConfig;
    test_script?: string;
  }> = [];

  const mapReq = (req: Collection["requests"][0]) => ({
    name: req.name,
    method: req.method,
    url: req.url,
    headers: req.headers,
    query_params: req.query_params,
    body_type: req.body_type,
    body: req.body,
    auth: req.auth,
    test_script: `af.test("Status is 2xx", () => {
  af.expect(af.response.status).to.be.above(199);
  af.expect(af.response.status).to.be.below(300);
});`,
  });

  collection.requests.forEach((r) => items.push(mapReq(r)));
  collection.folders.forEach((f) => f.requests.forEach((r) => items.push(mapReq(r))));
  return items;
}

export async function runCollection(
  collection: Collection,
  options?: { iterations?: number; delay_ms?: number; variables?: Record<string, string> },
): Promise<CollectionRunResult> {
  const res = await fetch(`${ARCFLOW_API}/v1/collections/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      collection_name: collection.name,
      requests: flattenCollectionRequests(collection),
      iterations: options?.iterations ?? 1,
      delay_ms: options?.delay_ms ?? 0,
      variables: options?.variables,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? "Collection run failed");
  }

  return res.json();
}
