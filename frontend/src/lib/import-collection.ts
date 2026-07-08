import type { ImportCollectionPayload, ImportFolderPayload, ImportRequestPayload } from "./postman-collection";
import { api } from "./api";

function toRequestPayload(req: ImportRequestPayload, folderId?: number) {
  return {
    name: req.name,
    folder_id: folderId ?? null,
    method: req.method,
    url: req.url,
    headers: req.headers,
    query_params: req.query_params,
    body_type: req.body_type,
    body: req.body,
    auth_type: req.auth_type,
    auth: req.auth,
  };
}

async function importFolder(collectionId: number, folder: ImportFolderPayload) {
  const created = (await api.collections.createFolder(collectionId, { name: folder.name })) as { id: number };
  for (const req of folder.requests) {
    await api.collections.createRequest(collectionId, toRequestPayload(req, created.id));
  }
  for (const sub of folder.folders) {
    await importFolder(collectionId, sub);
  }
}

export async function importPostmanCollection(payload: ImportCollectionPayload) {
  const col = await api.collections.create({
    name: payload.name,
    description: payload.description,
  }) as { id: number };

  for (const req of payload.requests) {
    await api.collections.createRequest(col.id, toRequestPayload(req));
  }
  for (const folder of payload.folders) {
    await importFolder(col.id, folder);
  }

  return col;
}
