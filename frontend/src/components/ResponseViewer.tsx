"use client";

import { RunResponse } from "@/types";
import { formatBytes, isJson, tryFormatJson } from "@/lib/utils";
import { useMemo, useState } from "react";

interface ResponseViewerProps {
  response: RunResponse | null;
  loading: boolean;
}

function highlightJson(json: string): string {
  return json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (match) => {
        let cls = "json-number";
        if (/^"/.test(match)) {
          cls = /:$/.test(match) ? "json-key" : "json-string";
        } else if (/true|false/.test(match)) {
          cls = "json-boolean";
        } else if (/null/.test(match)) {
          cls = "json-null";
        }
        return `<span class="${cls}">${match}</span>`;
      }
    );
}

function statusColor(status: number | null): string {
  if (!status) return "#eb2013";
  if (status >= 200 && status < 300) return "#0cbb52";
  if (status >= 300 && status < 400) return "#ffb400";
  return "#eb2013";
}

export default function ResponseViewer({ response, loading }: ResponseViewerProps) {
  const [bodyView, setBodyView] = useState<"pretty" | "raw">("pretty");
  const [section, setSection] = useState<"body" | "cookies" | "headers" | "tests">("body");

  const formattedBody = useMemo(() => {
    if (!response?.body) return "";
    if (bodyView === "raw") return response.body;
    return isJson(response.body) ? tryFormatJson(response.body) : response.body;
  }, [response?.body, bodyView]);

  if (loading) {
    return (
      <div className="pm-panel flex h-full items-center justify-center text-sm pm-muted">
        Sending request...
      </div>
    );
  }

  if (!response) {
    return (
      <div className="pm-panel flex h-full flex-col items-center justify-center pm-response-empty">
        <div className="pm-response-empty-icon">→</div>
        <p className="text-sm font-medium">Click Send to get a response</p>
        <p className="mt-1 text-xs">Enter a URL and send your request to see the response here</p>
      </div>
    );
  }

  if (response.error) {
    return (
      <div className="pm-panel flex h-full flex-col p-4">
        <div className="mb-2 flex items-center gap-3">
          <span className="pm-error-badge rounded px-2 py-0.5 text-xs font-semibold">Error</span>
          {response.time_ms !== null && <span className="text-xs pm-muted">{response.time_ms} ms</span>}
        </div>
        <div className="pm-error-box rounded p-4 text-sm">{response.error}</div>
      </div>
    );
  }

  return (
    <div className="pm-panel flex h-full flex-col">
      <div className="flex items-center gap-4 border-b border-[var(--pm-border)] px-4 py-2">
        <span
          className="rounded px-2 py-0.5 text-xs font-bold text-white"
          style={{ backgroundColor: statusColor(response.status) }}
        >
          {response.status} {response.status && response.status >= 200 && response.status < 300 ? "OK" : ""}
        </span>
        <span className="text-xs pm-muted">{response.time_ms} ms</span>
        <span className="text-xs pm-muted">{formatBytes(response.size)}</span>
        <div className="ml-auto flex gap-2">
          <button
            className={`pm-tab ${section === "body" ? "active" : ""}`}
            onClick={() => setSection("body")}
          >
            Body
          </button>
          <button
            className={`pm-tab ${section === "cookies" ? "active" : ""}`}
            onClick={() => setSection("cookies")}
          >
            Cookies
          </button>
          <button
            className={`pm-tab ${section === "headers" ? "active" : ""}`}
            onClick={() => setSection("headers")}
          >
            Headers ({Object.keys(response.headers).length})
          </button>
          {(response.tests?.length ?? 0) > 0 && (
            <button
              className={`pm-tab ${section === "tests" ? "active" : ""}`}
              onClick={() => setSection("tests")}
            >
              Test Results ({response.tests?.filter((t) => t.passed).length}/{response.tests?.length})
            </button>
          )}
        </div>
      </div>

      {section === "body" && (
        <>
          <div className="flex gap-2 border-b border-[var(--pm-border)] px-4">
            <button
              className={`pm-tab ${bodyView === "pretty" ? "active" : ""}`}
              onClick={() => setBodyView("pretty")}
            >
              Pretty
            </button>
            <button
              className={`pm-tab ${bodyView === "raw" ? "active" : ""}`}
              onClick={() => setBodyView("raw")}
            >
              Raw
            </button>
          </div>
          <div className="flex-1 overflow-auto p-4" style={{ background: "var(--pm-code-bg)" }}>
            {bodyView === "pretty" && isJson(formattedBody) ? (
              <div className="pm-json-preview">
                <pre
                  className="font-mono text-xs leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: highlightJson(formattedBody) }}
                />
              </div>
            ) : (
              <pre className="whitespace-pre-wrap font-mono text-xs">{formattedBody}</pre>
            )}
          </div>
        </>
      )}

      {section === "cookies" && (
        <div className="flex flex-1 flex-col items-center justify-center pm-muted">
          <p className="text-sm">Cookie management — Coming Soon</p>
        </div>
      )}

      {section === "headers" && (
        <div className="flex-1 overflow-auto p-4">
          <table className="pm-kv-table">
            <thead>
              <tr>
                <th>Key</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(response.headers).map(([key, value]) => (
                <tr key={key}>
                  <td className="font-medium text-xs">{key}</td>
                  <td className="break-all font-mono text-xs pm-muted">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === "tests" && (
        <div className="flex-1 overflow-auto p-4 space-y-2">
          {response.tests?.map((t) => (
            <div
              key={t.name}
              className={`flex items-start gap-2 rounded p-2 text-sm ${
                t.passed ? "bg-green-950/30" : "bg-red-950/30"
              }`}
            >
              <span className={t.passed ? "text-[var(--pm-success)]" : "text-[var(--pm-error)]"}>
                {t.passed ? "PASS" : "FAIL"}
              </span>
              <div>
                <p className="font-medium">{t.name}</p>
                {t.error && <p className="text-xs pm-muted mt-0.5">{t.error}</p>}
              </div>
            </div>
          ))}
          {response.logs && response.logs.length > 0 && (
            <div className="mt-4 border-t border-[var(--pm-border)] pt-3">
              <p className="text-xs font-medium pm-muted mb-2">Console</p>
              {response.logs.map((log, i) => (
                <p key={i} className="font-mono text-xs pm-muted">{log}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
