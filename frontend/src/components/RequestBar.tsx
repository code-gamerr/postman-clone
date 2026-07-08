"use client";

import { RequestTab, Environment } from "@/types";
import { HTTP_METHODS, METHOD_COLORS } from "@/lib/utils";
import { tabToCurl } from "@/lib/curl";
import { ChevronDown, Code2, Cookie, Loader2, Save } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import EnvironmentSelector from "./EnvironmentSelector";

interface RequestBarProps {
  tab: RequestTab;
  loading: boolean;
  environments: Environment[];
  activeEnvironment: Environment | null;
  onMethodChange: (method: RequestTab["method"]) => void;
  onUrlChange: (url: string) => void;
  onSend: () => void;
  onSave: () => void;
  onActivateEnv: (id: number) => void;
  onCreateEnv: (name: string, variables: { key: string; value: string; enabled: boolean }[]) => void;
  onUpdateEnv: (id: number, name: string, variables: { key: string; value: string; enabled: boolean }[]) => void;
}

export default function RequestBar({
  tab,
  loading,
  environments,
  activeEnvironment,
  onMethodChange,
  onUrlChange,
  onSend,
  onSave,
  onActivateEnv,
  onCreateEnv,
  onUpdateEnv,
}: RequestBarProps) {
  const [codeOpen, setCodeOpen] = useState(false);

  const copyCurl = async () => {
    const curl = tabToCurl(tab);
    if (!curl) {
      toast.error("Enter a URL first");
      return;
    }
    await navigator.clipboard.writeText(curl);
    toast.success("cURL copied to clipboard");
    setCodeOpen(false);
  };

  return (
    <div className="pm-panel border-b px-4 py-2">
      <div className="flex items-center gap-2">
        <div className="relative">
          <select
            className="pm-method-select appearance-none rounded pr-7 pl-3 py-1.5 text-xs font-bold cursor-pointer"
            style={{
              color: METHOD_COLORS[tab.method],
              backgroundColor: `${METHOD_COLORS[tab.method]}18`,
              border: `1px solid ${METHOD_COLORS[tab.method]}40`,
            }}
            value={tab.method}
            onChange={(e) => onMethodChange(e.target.value as RequestTab["method"])}
          >
            {HTTP_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <ChevronDown size={12} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 pm-muted" />
        </div>

        <input
          className="pm-input flex-1 font-mono text-sm"
          placeholder="Enter URL or paste a cURL command"
          value={tab.url}
          onChange={(e) => onUrlChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSend()}
        />

        <div className="relative">
          <button
            className="pm-btn pm-btn-secondary flex items-center gap-1 px-3 py-1.5"
            onClick={() => setCodeOpen((v) => !v)}
            title="Code snippet"
          >
            <Code2 size={14} />
            Code
          </button>
          {codeOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setCodeOpen(false)} />
              <div className="absolute right-0 top-full z-50 mt-1 min-w-[140px] rounded border border-[var(--pm-border)] bg-[var(--pm-dropdown)] py-1 shadow-lg">
                <button className="block w-full px-3 py-1.5 text-left text-xs pm-hover" onClick={copyCurl}>
                  cURL
                </button>
              </div>
            </>
          )}
        </div>

        <button className="pm-btn pm-btn-secondary px-3 py-1.5" onClick={onSave} title="Save">
          <Save size={14} />
          Save
        </button>
        <button
          className="pm-btn pm-btn-primary min-w-[72px] px-5 py-1.5 font-semibold"
          onClick={onSend}
          disabled={loading}
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : "Send"}
        </button>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <EnvironmentSelector
          environments={environments}
          activeEnvironment={activeEnvironment}
          onActivate={onActivateEnv}
          onCreate={onCreateEnv}
          onUpdate={onUpdateEnv}
        />
        <button className="flex items-center gap-1.5 text-xs pm-muted hover:text-[var(--pm-text)]" title="Cookies (Coming Soon)">
          <Cookie size={13} />
          Cookies
        </button>
        <span className="ml-auto text-[10px] pm-muted">Ctrl+Enter to send</span>
      </div>
    </div>
  );
}
