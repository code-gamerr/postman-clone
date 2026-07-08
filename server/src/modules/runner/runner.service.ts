import { Injectable } from "@nestjs/common";
import { assertSafeOutboundUrl } from "../../common/utils/ssrf";
import {
  buildUrlWithParams,
  KeyValueRow,
  resolveKeyValueRows,
  resolveVariables,
} from "../../common/utils/variables";
import { runScript, TestResult } from "./script-sandbox";
import { ExecuteDto } from "./runner.dto";

export type AuthConfig = {
  type: string;
  token?: string;
  username?: string;
  password?: string;
};

export type ExecuteRequestDto = ExecuteDto;

export type ExecuteResult = {
  status: number | null;
  headers: Record<string, string>;
  body: string;
  time_ms: number;
  size: number;
  error: string | null;
  tests: TestResult[];
  logs: string[];
  variables: Record<string, string>;
};

@Injectable()
export class RunnerService {
  async execute(dto: ExecuteRequestDto): Promise<ExecuteResult> {
    let variables = { ...(dto.variables ?? {}) };

    const method = dto.method.toUpperCase();
    let url = dto.url;
    let headers = [...(dto.headers ?? [])];
    let body = dto.body ?? "";
    let bodyType = dto.body_type ?? "none";
    let auth = dto.auth ?? { type: "none" };

    if (dto.pre_script?.trim()) {
      try {
        const pre = runScript(
          dto.pre_script,
          {
            variables,
            request: {
              method,
              url,
              headers: Object.fromEntries(
                headers.filter((h) => h.enabled !== false && h.key).map((h) => [h.key, h.value]),
              ),
              body,
            },
          },
          "prerequest",
        );
        variables = pre.variables;
      } catch (err) {
        return {
          status: null,
          headers: {},
          body: "",
          time_ms: 0,
          size: 0,
          error: err instanceof Error ? err.message : "Pre-request script failed",
          tests: [],
          logs: [],
          variables,
        };
      }
    }

    const resolvedUrl = resolveVariables(url, variables);
    const resolvedParams = resolveKeyValueRows(dto.query_params ?? [], variables);
    const finalUrl = buildUrlWithParams(resolvedUrl, resolvedParams);

    if (!finalUrl.startsWith("http://") && !finalUrl.startsWith("https://")) {
      return {
        status: null,
        headers: {},
        body: "",
        time_ms: 0,
        size: 0,
        error: "URL must start with http:// or https://",
        tests: [],
        logs: [],
        variables,
      };
    }

    try {
      assertSafeOutboundUrl(finalUrl);
    } catch (err) {
      return {
        status: null,
        headers: {},
        body: "",
        time_ms: 0,
        size: 0,
        error: err instanceof Error ? err.message : "Blocked URL",
        tests: [],
        logs: [],
        variables,
      };
    }

    const headerMap: Record<string, string> = {};
    for (const row of resolveKeyValueRows(headers, variables)) {
      if (row.enabled !== false && row.key) {
        headerMap[row.key] = row.value ?? "";
      }
    }
    Object.assign(headerMap, this.buildAuthHeaders(auth, variables));

    const resolvedBody = resolveVariables(body, variables);
    const init: RequestInit = {
      method,
      headers: headerMap,
      signal: AbortSignal.timeout(dto.timeout_ms ?? 30_000),
      redirect: "follow",
    };

    if (bodyType === "raw" && resolvedBody) {
      headerMap["Content-Type"] ??= "application/json";
      init.body = resolvedBody;
    } else if (bodyType === "x-www-form-urlencoded" && resolvedBody) {
      headerMap["Content-Type"] = "application/x-www-form-urlencoded";
      try {
        const rows = JSON.parse(resolvedBody) as KeyValueRow[];
        init.body = new URLSearchParams(
          Object.fromEntries(
            rows.filter((r) => r.enabled !== false && r.key).map((r) => [r.key, r.value ?? ""]),
          ),
        ).toString();
      } catch {
        init.body = resolvedBody;
      }
    }

    const start = performance.now();
    let status: number | null = null;
    let responseHeaders: Record<string, string> = {};
    let responseBody = "";
    let error: string | null = null;

    try {
      const response = await fetch(finalUrl, init);
      status = response.status;
      responseBody = await response.text();
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });
    } catch (err) {
      error =
        err instanceof Error && err.name === "TimeoutError"
          ? "Request timed out"
          : err instanceof Error
            ? err.message
            : "Network error";
    }

    const elapsed = Math.round(performance.now() - start);
    let tests: TestResult[] = [];
    let logs: string[] = [];

    if (dto.test_script?.trim() && !error) {
      const testRun = runScript(
        dto.test_script,
        {
          variables,
          request: {
            method,
            url: finalUrl,
            headers: headerMap,
            body: resolvedBody,
          },
          response: {
            status,
            body: responseBody,
            headers: responseHeaders,
          },
        },
        "test",
      );
      tests = testRun.tests;
      logs = testRun.logs;
      variables = testRun.variables;
    }

    return {
      status,
      headers: responseHeaders,
      body: responseBody,
      time_ms: elapsed,
      size: new TextEncoder().encode(responseBody).length,
      error,
      tests,
      logs,
      variables,
    };
  }

  private buildAuthHeaders(auth: AuthConfig, variables: Record<string, string>): Record<string, string> {
    if (auth.type === "bearer") {
      const token = resolveVariables(auth.token ?? "", variables);
      return token ? { Authorization: `Bearer ${token}` } : {};
    }
    if (auth.type === "basic") {
      const username = resolveVariables(auth.username ?? "", variables);
      const password = resolveVariables(auth.password ?? "", variables);
      const encoded = Buffer.from(`${username}:${password}`).toString("base64");
      return { Authorization: `Basic ${encoded}` };
    }
    return {};
  }
}
