export type ExecutionRequest = {
  method: string;
  url: string;
  headers: { key: string; value: string; enabled: boolean }[];
  params: { key: string; value: string; enabled: boolean }[];
  body: Record<string, unknown>;
  authConfig?: Record<string, unknown> | null;
  timeoutMs?: number;
  connectTimeoutMs?: number;
  maxRedirects?: number;
  disableTlsVerification?: boolean;
};

export type ExecutionTimings = {
  dns: number;
  tcpConnect: number;
  tlsHandshake: number;
  ttfb: number;
  download: number;
  total: number;
};

export type ExecutionResponse = {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  bodySizeBytes: number;
  truncated: boolean;
  objectStorageRef?: string;
  timings: ExecutionTimings;
  redirectChain: { url: string; status: number }[];
  tlsVerificationDisabled?: boolean;
};

export type ScriptTestResult = {
  name: string;
  passed: boolean;
  error?: string;
};

export type ExecutionResult = {
  response: ExecutionResponse;
  tests: ScriptTestResult[];
  console: { level: string; message: string }[];
  error?: { code: string; message: string };
};

export type ExecutionJobData = {
  jobId: string;
  userId: string;
  requestId?: string;
  request?: ExecutionRequest;
  environmentId?: string;
  collectionId?: string;
  workspaceId: string;
  localVariables?: Record<string, string>;
  correlationId?: string;
};

export type RunJobData = {
  runId: string;
  collectionId: string;
  userId: string;
  workspaceId: string;
  environmentId?: string;
  iterationCount: number;
  delayMs: number;
  dataFile?: { format: string; rows: Record<string, string>[] };
  stopOnFailure: boolean;
  subset?: { folderIds?: string[]; requestIds?: string[] };
  correlationId?: string;
};
