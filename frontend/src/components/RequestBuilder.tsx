"use client";

import { RequestTab } from "@/types";
import { useState } from "react";
import KeyValueTable from "./KeyValueTable";
import MonacoEditor from "./shared/MonacoEditor";
import { buildUrlWithParams, parseQueryFromUrl } from "@/lib/utils";

interface RequestBuilderProps {
  tab: RequestTab;
  onChange: (updates: Partial<RequestTab>) => void;
}

type BuilderTab = "params" | "authorization" | "headers" | "body" | "scripts" | "settings";

export default function RequestBuilder({ tab, onChange }: RequestBuilderProps) {
  const [activeSection, setActiveSection] = useState<BuilderTab>("params");

  const handleParamsChange = (queryParams: RequestTab["queryParams"]) => {
    const baseUrl = tab.url.split("?")[0];
    const newUrl = buildUrlWithParams(baseUrl, queryParams);
    onChange({ queryParams, url: newUrl, isDirty: true });
  };

  const syncParamsFromUrl = () => {
    const { baseUrl, params } = parseQueryFromUrl(tab.url);
    onChange({ url: baseUrl, queryParams: params.length ? params : tab.queryParams, isDirty: true });
  };

  const sections: { id: BuilderTab; label: string; count?: number; placeholder?: boolean }[] = [
    { id: "params", label: "Params", count: tab.queryParams.filter((p) => p.key && p.enabled).length },
    { id: "authorization", label: "Authorization" },
    { id: "headers", label: "Headers", count: tab.headers.filter((h) => h.key && h.enabled).length },
    { id: "body", label: "Body" },
    { id: "scripts", label: "Scripts" },
    { id: "settings", label: "Settings", placeholder: true },
  ];

  const bodyRows =
    tab.body && (tab.bodyType === "form-data" || tab.bodyType === "x-www-form-urlencoded")
      ? (() => {
          try {
            return JSON.parse(tab.body);
          } catch {
            return tab.queryParams;
          }
        })()
      : tab.queryParams;

  return (
    <div className="pm-panel flex flex-1 flex-col overflow-hidden">
      <div className="flex overflow-x-auto border-b border-[var(--pm-border)]">
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`pm-tab ${activeSection === s.id ? "active" : ""}`}
            onClick={() => setActiveSection(s.id)}
          >
            {s.label}
            {s.count !== undefined && s.count > 0 && (
              <span className="pm-count-badge ml-1.5 rounded px-1.5 text-[10px]">{s.count}</span>
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeSection === "params" && (
          <div>
            <p className="mb-3 text-xs pm-muted">
              Query parameters sync with the URL. Use <code className="text-[var(--pm-orange)]">{"{{variable}}"}</code> for environment variables.
            </p>
            <KeyValueTable rows={tab.queryParams} onChange={handleParamsChange} showDescription />
            <button type="button" onClick={syncParamsFromUrl} className="mt-2 text-xs text-[var(--pm-orange)] hover:underline">
              Sync from URL
            </button>
          </div>
        )}

        {activeSection === "authorization" && (
          <div className="max-w-lg space-y-4">
            <p className="text-xs pm-muted">This authorization will apply to the request.</p>
            <div>
              <label className="mb-1 block text-xs pm-muted">Type</label>
              <select
                className="pm-select w-full"
                value={tab.authType}
                onChange={(e) =>
                  onChange({
                    authType: e.target.value as RequestTab["authType"],
                    auth: { type: e.target.value as RequestTab["authType"] },
                    isDirty: true,
                  })
                }
              >
                <option value="none">No Auth</option>
                <option value="bearer">Bearer Token</option>
                <option value="basic">Basic Auth</option>
              </select>
            </div>
            {tab.authType === "bearer" && (
              <div>
                <label className="mb-1 block text-xs pm-muted">Token</label>
                <input
                  className="pm-input font-mono"
                  value={tab.auth.token || ""}
                  onChange={(e) => onChange({ auth: { ...tab.auth, token: e.target.value }, isDirty: true })}
                  placeholder="Enter token or {{api_key}}"
                />
              </div>
            )}
            {tab.authType === "basic" && (
              <>
                <div>
                  <label className="mb-1 block text-xs pm-muted">Username</label>
                  <input
                    className="pm-input"
                    value={tab.auth.username || ""}
                    onChange={(e) => onChange({ auth: { ...tab.auth, username: e.target.value }, isDirty: true })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs pm-muted">Password</label>
                  <input
                    className="pm-input"
                    type="password"
                    value={tab.auth.password || ""}
                    onChange={(e) => onChange({ auth: { ...tab.auth, password: e.target.value }, isDirty: true })}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {activeSection === "headers" && (
          <KeyValueTable rows={tab.headers} onChange={(headers) => onChange({ headers, isDirty: true })} showDescription />
        )}

        {activeSection === "body" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(["none", "raw", "form-data", "x-www-form-urlencoded"] as const).map((type) => (
                <label key={type} className="pm-body-type-radio">
                  <input
                    type="radio"
                    name="bodyType"
                    checked={tab.bodyType === type}
                    onChange={() => onChange({ bodyType: type, isDirty: true })}
                  />
                  {type === "raw" ? "raw" : type === "form-data" ? "form-data" : type === "x-www-form-urlencoded" ? "x-www-form-urlencoded" : "none"}
                </label>
              ))}
            </div>
            {tab.bodyType === "none" && (
              <p className="text-xs pm-muted">This request does not have a body.</p>
            )}
            {tab.bodyType === "raw" && (
              <MonacoEditor value={tab.body} onChange={(body) => onChange({ body, isDirty: true })} language="json" height="260px" />
            )}
            {(tab.bodyType === "form-data" || tab.bodyType === "x-www-form-urlencoded") && (
              <KeyValueTable rows={bodyRows} onChange={(rows) => onChange({ body: JSON.stringify(rows), isDirty: true })} />
            )}
          </div>
        )}

        {activeSection === "scripts" && (
          <div className="space-y-4">
            <p className="rounded border border-[var(--pm-border)] bg-[var(--pm-input-bg)] px-3 py-2 text-xs pm-muted">
              Pre-request scripts run before the HTTP call. Tests run after the response. Use <code className="text-[var(--pm-orange)]">pm</code> or <code className="text-[var(--pm-orange)]">af</code> APIs.
            </p>
            <div>
              <label className="mb-2 block text-xs font-medium">Pre-request Script</label>
              <MonacoEditor value={tab.preScript} onChange={(preScript) => onChange({ preScript, isDirty: true })} height="120px" />
            </div>
            <div>
              <label className="mb-2 block text-xs font-medium">Tests</label>
              <MonacoEditor value={tab.testScript} onChange={(testScript) => onChange({ testScript, isDirty: true })} height="160px" />
            </div>
          </div>
        )}

        {activeSection === "settings" && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm font-medium">Request Settings</p>
            <p className="mt-1 text-xs pm-muted">Timeout, redirects, and SSL verification — coming soon.</p>
          </div>
        )}
      </div>
    </div>
  );
}
