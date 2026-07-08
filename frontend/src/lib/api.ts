import { LEGACY_API, USE_ARCFLOW_RUNNER } from "./api/config";
import { executeRequest, runCollection } from "./api/execute";
import type { Environment, RunResponse } from "@/types";

async function legacyRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${LEGACY_API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  if (res.status === 204) return {} as T;
  return res.json();
}

function environmentVariables(env: Environment | null): Record<string, string> {
  if (!env) return {};
  return Object.fromEntries(
    env.variables.filter((v) => v.enabled && v.key).map((v) => [v.key, v.value]),
  );
}

export const api = {
  collections: {
    list: () => legacyRequest<import("@/types").Collection[]>("/api/collections"),
    create: (data: { name: string; description?: string }) =>
      legacyRequest("/api/collections", { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: { name?: string; description?: string }) =>
      legacyRequest(`/api/collections/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id: number) => legacyRequest(`/api/collections/${id}`, { method: "DELETE" }),
    createFolder: (collectionId: number, data: { name: string; parent_folder_id?: number }) =>
      legacyRequest(`/api/collections/${collectionId}/folders`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updateFolder: (folderId: number, data: { name: string }) =>
      legacyRequest(`/api/collections/folders/${folderId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteFolder: (folderId: number) =>
      legacyRequest(`/api/collections/folders/${folderId}`, { method: "DELETE" }),
    createRequest: (collectionId: number, data: Record<string, unknown>) =>
      legacyRequest<import("@/types").SavedRequest>(`/api/collections/${collectionId}/requests`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updateRequest: (requestId: number, data: Record<string, unknown>) =>
      legacyRequest<import("@/types").SavedRequest>(`/api/collections/requests/${requestId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteRequest: (requestId: number) =>
      legacyRequest(`/api/collections/requests/${requestId}`, { method: "DELETE" }),
  },
  environments: {
    list: () => legacyRequest<import("@/types").Environment[]>("/api/environments"),
    create: (data: { name: string; variables?: { key: string; value: string; enabled: boolean }[] }) =>
      legacyRequest("/api/environments", { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: Record<string, unknown>) =>
      legacyRequest(`/api/environments/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id: number) => legacyRequest(`/api/environments/${id}`, { method: "DELETE" }),
    activate: (id: number) =>
      legacyRequest(`/api/environments/${id}/activate`, { method: "POST" }),
  },
  history: {
    list: (search?: string) =>
      legacyRequest<import("@/types").HistoryEntry[]>(
        `/api/history${search ? `?search=${encodeURIComponent(search)}` : ""}`,
      ),
    delete: (id: number) => legacyRequest(`/api/history/${id}`, { method: "DELETE" }),
    clear: () => legacyRequest("/api/history", { method: "DELETE" }),
  },
  async run(
    data: Record<string, unknown>,
    activeEnvironment?: Environment | null,
  ): Promise<RunResponse> {
    if (USE_ARCFLOW_RUNNER) {
      const result = await executeRequest({
        method: String(data.method ?? "GET"),
        url: String(data.url ?? ""),
        headers: (data.headers as import("@/types").KeyValueRow[]) ?? [],
        query_params: (data.query_params as import("@/types").KeyValueRow[]) ?? [],
        body_type: String(data.body_type ?? "none"),
        body: String(data.body ?? ""),
        auth: (data.auth as import("@/types").AuthConfig) ?? { type: "none" },
        pre_script: String(data.pre_script ?? ""),
        test_script: String(data.test_script ?? ""),
        variables: environmentVariables(activeEnvironment ?? null),
      });

      if (data.save_history !== false) {
        try {
          const legacy = await legacyRequest<RunResponse>("/api/run", {
            method: "POST",
            body: JSON.stringify({ ...data, save_history: true }),
          });
          return { ...result, history_id: legacy.history_id };
        } catch {
          return result;
        }
      }
      return result;
    }

    return legacyRequest<RunResponse>("/api/run", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  runCollection: runCollection,
};
