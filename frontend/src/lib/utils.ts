import { HttpMethod, KeyValueRow, RequestTab } from "@/types";

export const HTTP_METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

export const METHOD_COLORS: Record<string, string> = {
  GET: "#61affe",
  POST: "#49cc90",
  PUT: "#fca130",
  PATCH: "#50e3c2",
  DELETE: "#f93e3e",
  HEAD: "#9012fe",
  OPTIONS: "#0d5aa7",
};

export function createEmptyRow(): KeyValueRow {
  return { key: "", value: "", enabled: true, description: "" };
}

export function createNewTab(name = "Untitled Request"): RequestTab {
  return {
    id: crypto.randomUUID(),
    name,
    method: "GET",
    url: "",
    headers: [createEmptyRow()],
    queryParams: [createEmptyRow()],
    bodyType: "none",
    body: "",
    authType: "none",
    auth: { type: "none" },
    preScript: "",
    testScript: `pm.test("Status code is 2xx", () => {
  pm.expect(pm.response.code).to.be.above(199);
  pm.expect(pm.response.code).to.be.below(300);
});`,
    isDirty: false,
  };
}

export function parseQueryFromUrl(url: string): { baseUrl: string; params: KeyValueRow[] } {
  try {
    const parsed = new URL(url);
    const params: KeyValueRow[] = [];
    parsed.searchParams.forEach((value, key) => {
      params.push({ key, value, enabled: true });
    });
    parsed.search = "";
    return { baseUrl: parsed.toString().replace(/\/$/, "") || url.split("?")[0], params };
  } catch {
    const [base, query] = url.split("?");
    if (!query) return { baseUrl: url, params: [createEmptyRow()] };
    const params = query.split("&").map((pair) => {
      const [key, value = ""] = pair.split("=");
      return { key: decodeURIComponent(key), value: decodeURIComponent(value), enabled: true };
    });
    return { baseUrl: base, params: params.length ? params : [createEmptyRow()] };
  }
}

export function buildUrlWithParams(baseUrl: string, params: KeyValueRow[]): string {
  const enabled = params.filter((p) => p.enabled && p.key);
  if (!enabled.length) return baseUrl;
  const query = enabled.map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`).join("&");
  const separator = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${separator}${query}`;
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function tryFormatJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

export function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

export function savedRequestToTab(req: import("@/types").SavedRequest): RequestTab {
  return {
    id: crypto.randomUUID(),
    name: req.name,
    method: req.method as HttpMethod,
    url: req.url,
    headers: req.headers.length ? req.headers : [createEmptyRow()],
    queryParams: req.query_params.length ? req.query_params : [createEmptyRow()],
    bodyType: req.body_type as RequestTab["bodyType"],
    body: req.body,
    authType: req.auth_type as RequestTab["authType"],
    auth: { ...req.auth, type: req.auth_type as RequestTab["authType"] },
    preScript: "",
    testScript: "",
    savedRequestId: req.id,
    collectionId: req.collection_id,
    isDirty: false,
  };
}

export function historyToTab(entry: import("@/types").HistoryEntry): RequestTab {
  let name = entry.url;
  try {
    const parsed = new URL(entry.url.startsWith("http") ? entry.url : `https://${entry.url}`);
    name = `${entry.method} ${parsed.pathname}`;
  } catch {
    name = `${entry.method} ${entry.url.slice(0, 30)}`;
  }
  return {
    id: crypto.randomUUID(),
    name,
    method: entry.method as HttpMethod,
    url: entry.url,
    headers: entry.headers.length ? entry.headers : [createEmptyRow()],
    queryParams: entry.query_params.length ? entry.query_params : [createEmptyRow()],
    bodyType: entry.body_type as RequestTab["bodyType"],
    body: entry.body,
    authType: entry.auth_type as RequestTab["authType"],
    auth: { ...entry.auth, type: entry.auth_type as RequestTab["authType"] },
    preScript: "",
    testScript: "",
    isDirty: false,
  };
}
