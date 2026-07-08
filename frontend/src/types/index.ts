export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

export type BodyType = "none" | "raw" | "form-data" | "x-www-form-urlencoded";

export type AuthType = "none" | "bearer" | "basic";

export interface KeyValueRow {
  key: string;
  value: string;
  enabled: boolean;
  description?: string;
}

export interface AuthConfig {
  type: AuthType;
  token?: string;
  username?: string;
  password?: string;
}

export interface RequestTab {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers: KeyValueRow[];
  queryParams: KeyValueRow[];
  bodyType: BodyType;
  body: string;
  authType: AuthType;
  auth: AuthConfig;
  preScript: string;
  testScript: string;
  savedRequestId?: number;
  collectionId?: number;
  isDirty: boolean;
}

export interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

export interface RunResponse {
  status: number | null;
  headers: Record<string, string>;
  body: string;
  time_ms: number | null;
  size: number | null;
  error: string | null;
  history_id: number | null;
  tests?: TestResult[];
  logs?: string[];
}

export interface SavedRequest {
  id: number;
  collection_id: number;
  folder_id: number | null;
  name: string;
  method: string;
  url: string;
  headers: KeyValueRow[];
  query_params: KeyValueRow[];
  body_type: string;
  body: string;
  auth_type: string;
  auth: AuthConfig;
}

export interface Folder {
  id: number;
  name: string;
  parent_folder_id: number | null;
  sort_order: number;
  requests: SavedRequest[];
}

export interface Collection {
  id: number;
  name: string;
  description: string;
  folders: Folder[];
  requests: SavedRequest[];
}

export interface EnvironmentVariable {
  id: number;
  key: string;
  value: string;
  enabled: boolean;
}

export interface Environment {
  id: number;
  name: string;
  is_active: boolean;
  variables: EnvironmentVariable[];
}

export interface CollectionRunResult {
  run_id: string;
  collection_name: string;
  results: Array<{
    name: string;
    method: string;
    url: string;
    iteration: number;
    status: number | null;
    time_ms: number;
    error: string | null;
    tests: TestResult[];
    test_passed: number;
    test_failed: number;
  }>;
  summary: {
    requests: number;
    iterations: number;
    tests_total: number;
    tests_passed: number;
    tests_failed: number;
    avg_time_ms: number;
    failed_requests: number;
  };
}

export interface HistoryEntry {
  id: number;
  method: string;
  url: string;
  headers: KeyValueRow[];
  query_params: KeyValueRow[];
  body_type: string;
  body: string;
  auth_type: string;
  auth: AuthConfig;
  response_status: number | null;
  response_headers: Record<string, string>;
  response_body: string;
  response_time_ms: number | null;
  response_size: number | null;
  error: string | null;
  created_at: string;
}
