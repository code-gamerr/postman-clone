import type { Collection, KeyValueRow, SavedRequest } from "@/types";

type PostmanUrl =
  | string
  | {
      raw?: string;
      host?: string[];
      path?: string[];
      query?: { key: string; value: string; disabled?: boolean }[];
    };

type PostmanRequest = {
  method?: string;
  header?: { key: string; value: string; disabled?: boolean }[];
  url?: PostmanUrl;
  body?: {
    mode?: string;
    raw?: string;
    urlencoded?: { key: string; value: string; disabled?: boolean }[];
    formdata?: { key: string; value: string; disabled?: boolean }[];
  };
  auth?: {
    type?: string;
    bearer?: { key: string; value: string }[];
    basic?: { key: string; value: string }[];
  };
};

type PostmanItem = {
  name: string;
  request?: PostmanRequest;
  item?: PostmanItem[];
};

type PostmanCollectionJson = {
  info?: { name?: string; description?: string; schema?: string };
  item?: PostmanItem[];
};

export type ImportRequestPayload = {
  name: string;
  method: string;
  url: string;
  headers: KeyValueRow[];
  query_params: KeyValueRow[];
  body_type: string;
  body: string;
  auth_type: string;
  auth: Record<string, string>;
};

export type ImportFolderPayload = {
  name: string;
  requests: ImportRequestPayload[];
  folders: ImportFolderPayload[];
};

export type ImportCollectionPayload = {
  name: string;
  description?: string;
  requests: ImportRequestPayload[];
  folders: ImportFolderPayload[];
};

function kvRows(
  rows: { key: string; value: string; disabled?: boolean }[] | undefined,
): KeyValueRow[] {
  return (rows ?? [])
    .filter((r) => r.key)
    .map((r) => ({ key: r.key, value: r.value ?? "", enabled: !r.disabled }));
}

function urlFromPostman(url: PostmanUrl | undefined): { url: string; query: KeyValueRow[] } {
  if (!url) return { url: "", query: [] };
  if (typeof url === "string") return { url, query: [] };
  const raw = url.raw ?? "";
  const query = kvRows(url.query);
  return { url: raw.split("?")[0] || raw, query };
}

function bodyFromPostman(req: PostmanRequest): { body_type: string; body: string } {
  const mode = req.body?.mode ?? "raw";
  if (mode === "formdata") {
    const rows = kvRows(req.body?.formdata);
    return { body_type: "form-data", body: JSON.stringify(rows) };
  }
  if (mode === "urlencoded") {
    const rows = kvRows(req.body?.urlencoded);
    return { body_type: "x-www-form-urlencoded", body: JSON.stringify(rows) };
  }
  if (mode === "raw" && req.body?.raw) {
    return { body_type: "raw", body: req.body.raw };
  }
  return { body_type: "none", body: "" };
}

function authFromPostman(req: PostmanRequest): { auth_type: string; auth: Record<string, string> } {
  const type = req.auth?.type ?? "noauth";
  if (type === "bearer") {
    const token = req.auth?.bearer?.find((b) => b.key === "token")?.value ?? "";
    return { auth_type: "bearer", auth: { token } };
  }
  if (type === "basic") {
    const username = req.auth?.basic?.find((b) => b.key === "username")?.value ?? "";
    const password = req.auth?.basic?.find((b) => b.key === "password")?.value ?? "";
    return { auth_type: "basic", auth: { username, password } };
  }
  return { auth_type: "none", auth: {} };
}

function parseRequest(item: PostmanItem): ImportRequestPayload | null {
  if (!item.request) return null;
  const { url, query } = urlFromPostman(item.request.url);
  const body = bodyFromPostman(item.request);
  const auth = authFromPostman(item.request);
  return {
    name: item.name,
    method: (item.request.method ?? "GET").toUpperCase(),
    url,
    headers: kvRows(item.request.header),
    query_params: query,
    body_type: body.body_type,
    body: body.body,
    auth_type: auth.auth_type,
    auth: auth.auth,
  };
}

function parseFolder(item: PostmanItem): ImportFolderPayload {
  const requests: ImportRequestPayload[] = [];
  const folders: ImportFolderPayload[] = [];
  for (const child of item.item ?? []) {
    if (child.request) {
      const req = parseRequest(child);
      if (req) requests.push(req);
    } else if (child.item) {
      folders.push(parseFolder(child));
    }
  }
  return { name: item.name, requests, folders };
}

export function parsePostmanCollection(json: unknown): ImportCollectionPayload {
  const data = json as PostmanCollectionJson;
  const requests: ImportRequestPayload[] = [];
  const folders: ImportFolderPayload[] = [];

  for (const item of data.item ?? []) {
    if (item.request) {
      const req = parseRequest(item);
      if (req) requests.push(req);
    } else if (item.item) {
      folders.push(parseFolder(item));
    }
  }

  return {
    name: data.info?.name?.trim() || "Imported Collection",
    description: data.info?.description,
    requests,
    folders,
  };
}

function savedRequestToPostmanItem(req: SavedRequest): PostmanItem {
  const auth =
    req.auth_type === "bearer"
      ? { type: "bearer", bearer: [{ key: "token", value: req.auth?.token ?? "", type: "string" }] }
      : req.auth_type === "basic"
        ? {
            type: "basic",
            basic: [
              { key: "username", value: req.auth?.username ?? "", type: "string" },
              { key: "password", value: req.auth?.password ?? "", type: "string" },
            ],
          }
        : { type: "noauth" };

  let body: PostmanRequest["body"];
  if (req.body_type === "form-data") {
    const rows = JSON.parse(req.body || "[]") as KeyValueRow[];
    body = { mode: "formdata", formdata: rows.map((r) => ({ key: r.key, value: r.value, disabled: !r.enabled })) };
  } else if (req.body_type === "x-www-form-urlencoded") {
    const rows = JSON.parse(req.body || "[]") as KeyValueRow[];
    body = { mode: "urlencoded", urlencoded: rows.map((r) => ({ key: r.key, value: r.value, disabled: !r.enabled })) };
  } else if (req.body_type === "raw" && req.body) {
    body = { mode: "raw", raw: req.body };
  }

  return {
    name: req.name,
    request: {
      method: req.method,
      header: req.headers.map((h) => ({ key: h.key, value: h.value, disabled: !h.enabled })),
      url: {
        raw: req.url,
        query: req.query_params.map((p) => ({ key: p.key, value: p.value, disabled: !p.enabled })),
      },
      body,
      auth,
    },
  };
}

function folderToPostmanItems(folder: Collection["folders"][0]): PostmanItem {
  return {
    name: folder.name,
    item: folder.requests.map(savedRequestToPostmanItem),
  };
}

export function collectionToPostmanV2(col: Collection): PostmanCollectionJson {
  return {
    info: {
      name: col.name,
      description: col.description,
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    item: [
      ...col.requests.map(savedRequestToPostmanItem),
      ...col.folders.map(folderToPostmanItems),
    ],
  };
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
