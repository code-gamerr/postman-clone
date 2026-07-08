"use client";

import { HistoryEntry } from "@/types";
import { Clock, Search, Trash2 } from "lucide-react";
import { METHOD_COLORS } from "@/lib/utils";

interface HistoryPanelProps {
  embedded?: boolean;
  history: HistoryEntry[];
  historySearch: string;
  onHistorySearch: (q: string) => void;
  onOpenHistory: (entry: HistoryEntry) => void;
  onDeleteHistory: (id: number) => void;
  onClearHistory: () => void;
}

export default function HistoryPanel({
  embedded = false,
  history,
  historySearch,
  onHistorySearch,
  onOpenHistory,
  onDeleteHistory,
  onClearHistory,
}: HistoryPanelProps) {
  return (
    <div className={embedded ? "flex h-full flex-col" : "pm-sidebar flex h-full w-[300px] shrink-0 flex-col border-r"}>
      {!embedded && (
        <div className="flex items-center justify-between border-b border-[var(--pm-border)] px-4 py-2.5">
          <h2 className="text-sm font-semibold">History</h2>
          <button onClick={onClearHistory} className="pm-muted hover:text-[var(--pm-error)]" title="Clear all history">
            <Trash2 size={14} />
          </button>
        </div>
      )}
      {embedded && (
        <div className="flex items-center justify-between border-b border-[var(--pm-border)] px-3 py-2">
          <span className="text-xs font-medium pm-muted">Recent requests</span>
          <button onClick={onClearHistory} className="pm-muted hover:text-[var(--pm-error)]" title="Clear all history">
            <Trash2 size={14} />
          </button>
        </div>
      )}

      <div className="px-3 py-2">
        <div className="relative">
          <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 pm-muted" />
          <input
            className="pm-input w-full py-1 pl-7 pr-2 text-xs"
            placeholder="Search history"
            value={historySearch}
            onChange={(e) => onHistorySearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {history.map((entry) => (
          <div key={entry.id} className="group flex items-center rounded px-1 py-0.5 pm-hover">
            <button onClick={() => onOpenHistory(entry)} className="flex min-w-0 flex-1 items-center gap-2 px-1 text-left">
              <span
                className="w-8 shrink-0 text-[10px] font-bold"
                style={{ color: METHOD_COLORS[entry.method] || "#666" }}
              >
                {entry.method}
              </span>
              <span className="truncate text-xs pm-muted">{entry.url}</span>
              <Clock size={10} className="ml-auto shrink-0 pm-muted opacity-40" />
            </button>
            <button
              onClick={() => onDeleteHistory(entry.id)}
              className="hidden shrink-0 p-0.5 pm-muted group-hover:block hover:text-[var(--pm-error)]"
              title="Delete entry"
            >
              <Trash2 size={11} />
            </button>
          </div>
        ))}
        {history.length === 0 && (
          <p className="px-2 py-4 text-center text-xs pm-muted">No history yet. Send a request to get started.</p>
        )}
      </div>
    </div>
  );
}
