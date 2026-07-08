import { Types } from "mongoose";
import { encryptAuthConfig, encryptVariables } from "../../common/crypto.js";
import { Collection } from "../../models/Collection.js";
import { Folder } from "../../models/Folder.js";
import { Request } from "../../models/Request.js";

export async function resolveCollectionWorkspace(collectionId: string) {
  if (!Types.ObjectId.isValid(collectionId)) return null;
  const collection = await Collection.findById(collectionId).lean();
  if (!collection) return null;
  return { collection, workspaceId: collection.workspaceId.toString() };
}

export function mapPostmanBody(body: Record<string, unknown> | undefined) {
  if (!body) return { mode: "none" };
  const mode = body.mode as string;
  if (mode === "raw") {
    const opts = body.options as { language?: string } | undefined;
    return { mode: "raw", content: (body.raw as string) ?? "", language: opts?.language ?? "json" };
  }
  if (mode === "urlencoded") return { mode: "urlencoded", params: body.urlencoded ?? [] };
  if (mode === "formdata") return { mode: "form-data", params: body.formdata ?? [] };
  if (mode === "file") return { mode: "binary", fileRef: "", fileName: "", contentType: "application/octet-stream" };
  if (mode === "graphql") {
    const gql = body.graphql as { query?: string; variables?: unknown } | undefined;
    return { mode: "graphql", query: gql?.query ?? "", variables: JSON.stringify(gql?.variables ?? {}) };
  }
  return { mode: "none" };
}

export function exportPostmanBody(body: Record<string, unknown>) {
  const mode = body.mode;
  if (mode === "raw") return { mode: "raw", raw: body.content, options: { language: body.language ?? "json" } };
  if (mode === "urlencoded") return { mode: "urlencoded", urlencoded: body.params };
  if (mode === "form-data") return { mode: "formdata", formdata: body.params };
  if (mode === "binary") return { mode: "file", file: {} };
  if (mode === "graphql") return { mode: "graphql", graphql: { query: body.query, variables: JSON.parse(String(body.variables || "{}")) } };
  return { mode: "raw", raw: "" };
}

export async function importPostmanCollection(
  workspaceId: string,
  userId: string,
  payload: Record<string, unknown>,
) {
  const info = payload.info as { name?: string; description?: string };
  const collection = await Collection.create({
    workspaceId: new Types.ObjectId(workspaceId),
    name: info?.name ?? "Imported Collection",
    description: (info?.description as string) ?? "",
    variables: encryptVariables(
      ((payload.variable as { key: string; value: string; type?: string }[]) ?? []).map((v) => ({
        key: v.key,
        value: v.value,
        isSecret: v.type === "secret",
      })),
    ),
    authConfig: encryptAuthConfig((payload.auth as Record<string, unknown>) ?? { type: "noauth" }),
    createdBy: new Types.ObjectId(userId),
  });

  async function walkItems(items: unknown[], parentFolderId: string | null) {
    for (const item of items as Record<string, unknown>[]) {
      if (item.item) {
        const folder = await Folder.create({
          collectionId: collection._id,
          parentFolderId: parentFolderId ? new Types.ObjectId(parentFolderId) : null,
          name: String(item.name ?? "Folder"),
          description: String(item.description ?? ""),
          preRequestScript: joinEvents(item.event, "prerequest"),
          testScript: joinEvents(item.event, "test"),
        });
        await walkItems(item.item as unknown[], folder._id.toString());
      } else if (item.request) {
        const req = item.request as Record<string, unknown>;
        const url = typeof req.url === "string" ? req.url : (req.url as { raw?: string })?.raw ?? "";
        await Request.create({
          collectionId: collection._id,
          folderId: parentFolderId ? new Types.ObjectId(parentFolderId) : null,
          name: String(item.name ?? "Request"),
          method: String(req.method ?? "GET").toUpperCase(),
          url,
          headers: (req.header as unknown[]) ?? [],
          params: (req.url as { query?: unknown[] })?.query ?? [],
          body: mapPostmanBody(req.body as Record<string, unknown>),
          authConfig: encryptAuthConfig((req.auth as Record<string, unknown>) ?? null),
          preRequestScript: joinEvents(item.event, "prerequest"),
          testScript: joinEvents(item.event, "test"),
        });
      }
    }
  }

  await walkItems((payload.item as unknown[]) ?? [], null);
  return { collectionId: collection._id.toString() };
}

function joinEvents(events: unknown, listen: string) {
  const list = (events as { listen?: string; script?: { exec?: string[] } }[]) ?? [];
  const match = list.find((e) => e.listen === listen);
  return match?.script?.exec?.join("\n") ?? null;
}

export async function exportPostmanCollection(collectionId: string) {
  const collection = await Collection.findById(collectionId).lean();
  if (!collection) throw new Error("Collection not found");

  const folders = await Folder.find({ collectionId: collection._id }).lean();
  const requests = await Request.find({ collectionId: collection._id }).lean();

  function folderItems(parentId: string | null): unknown[] {
    const childFolders = folders.filter((f) => (f.parentFolderId?.toString() ?? null) === parentId);
    const childRequests = requests.filter((r) => (r.folderId?.toString() ?? null) === parentId);

    const items: unknown[] = [];
    for (const folder of childFolders) {
      items.push({
        name: folder.name,
        description: folder.description,
        item: folderItems(folder._id.toString()),
        event: eventsFromScripts(folder.preRequestScript, folder.testScript),
      });
    }
    for (const req of childRequests) {
      items.push({
        name: req.name,
        request: {
          method: req.method,
          header: req.headers,
          url: { raw: req.url, query: req.params },
          body: exportPostmanBody(req.body as Record<string, unknown>),
          auth: req.authConfig,
        },
        event: eventsFromScripts(req.preRequestScript, req.testScript),
      });
    }
    return items;
  }

  return {
    info: {
      name: collection.name,
      description: collection.description,
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    item: folderItems(null),
    variable: collection.variables,
    auth: collection.authConfig,
  };
}

function eventsFromScripts(pre?: string | null, test?: string | null) {
  const events = [];
  if (pre) events.push({ listen: "prerequest", script: { type: "text/javascript", exec: pre.split("\n") } });
  if (test) events.push({ listen: "test", script: { type: "text/javascript", exec: test.split("\n") } });
  return events;
}

export function parseCurl(curl: string) {
  const normalized = curl.replace(/\\\s*\r?\n/g, " ").replace(/\s+/g, " ").trim();

  const methodMatch = normalized.match(/(?:^|\s)-X\s+(\w+)/i);
  const urlMatch =
    normalized.match(/['"](https?:\/\/[^'"]+)['"]/) ||
    normalized.match(/(?:^|\s)(https?:\/\/\S+)/i);

  const headers: { key: string; value: string; enabled: boolean }[] = [];
  for (const m of normalized.matchAll(/(?:^|\s)-H\s+(['"])(.*?)\1/gi)) {
    const raw = m[2]!;
    const colonIdx = raw.indexOf(":");
    if (colonIdx > 0) {
      headers.push({
        key: raw.slice(0, colonIdx).trim(),
        value: raw.slice(colonIdx + 1).trim(),
        enabled: true,
      });
    }
  }

  let body: Record<string, unknown> = { mode: "none" };
  const dataMatch =
    normalized.match(/(?:^|\s)(?:-d|--data(?:-raw|-binary|-urlencode)?)\s+(['"])([\s\S]*?)\1/i) ||
    normalized.match(/(?:^|\s)(?:-d|--data(?:-raw|-binary|-urlencode)?)\s+(\S+)/i);
  if (dataMatch) {
    const content = (dataMatch[2] ?? dataMatch[1] ?? "").trim();
    const isJson = content.startsWith("{") || content.startsWith("[");
    body = { mode: "raw", content, language: isJson ? "json" : "text" };
  }

  return {
    name: "Imported cURL",
    method: (methodMatch?.[1] ?? "GET").toUpperCase(),
    url: urlMatch?.[1] ?? "",
    headers,
    params: [],
    body,
  };
}

export function exportCurl(req: { method: string; url: string; headers: { key: string; value: string; enabled: boolean }[] }) {
  const headers = req.headers
    .filter((h) => h.enabled)
    .map((h) => `-H '${h.key}: ${h.value}'`)
    .join(" ");
  return `curl -X ${req.method} ${headers} '${req.url}'`.trim();
}
