"use client";

import { CollectionRunResult } from "@/types";
import Modal from "./Modal";

interface CollectionRunnerModalProps {
  open: boolean;
  onClose: () => void;
  running: boolean;
  result: CollectionRunResult | null;
}

export default function CollectionRunnerModal({
  open,
  onClose,
  running,
  result,
}: CollectionRunnerModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={result ? `Run: ${result.collection_name}` : "Collection Runner"}>
      {running && (
        <div className="py-12 text-center text-sm pm-muted">Running collection…</div>
      )}
      {!running && result && (
        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="rounded bg-[var(--pm-input-bg)] p-2">
              <p className="font-bold text-lg">{result.summary.requests}</p>
              <p className="pm-muted">Requests</p>
            </div>
            <div className="rounded bg-[var(--pm-input-bg)] p-2">
              <p className="font-bold text-lg text-[var(--pm-success)]">{result.summary.tests_passed}</p>
              <p className="pm-muted">Passed</p>
            </div>
            <div className="rounded bg-[var(--pm-input-bg)] p-2">
              <p className="font-bold text-lg text-[var(--pm-error)]">{result.summary.tests_failed}</p>
              <p className="pm-muted">Failed</p>
            </div>
            <div className="rounded bg-[var(--pm-input-bg)] p-2">
              <p className="font-bold text-lg">{result.summary.avg_time_ms}ms</p>
              <p className="pm-muted">Avg time</p>
            </div>
          </div>
          <div className="space-y-2">
            {result.results.map((r, i) => (
              <div key={`${r.name}-${i}`} className="rounded border border-[var(--pm-border)] p-3 text-xs">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-medium">{r.name}</span>
                  <span
                    className="rounded px-1.5 py-0.5 font-bold text-white"
                    style={{
                      backgroundColor:
                        r.error || !r.status ? "#eb2013" : r.status < 300 ? "#0cbb52" : "#eb2013",
                    }}
                  >
                    {r.status ?? "ERR"}
                  </span>
                </div>
                <p className="pm-muted font-mono truncate">{r.method} {r.url}</p>
                <p className="pm-muted mt-1">{r.time_ms} ms · {r.test_passed} passed · {r.test_failed} failed</p>
                {r.tests.map((t) => (
                  <div
                    key={t.name}
                    className={`mt-1 flex items-center gap-2 ${t.passed ? "text-[var(--pm-success)]" : "text-[var(--pm-error)]"}`}
                  >
                    <span>{t.passed ? "✓" : "✗"}</span>
                    <span>{t.name}</span>
                    {t.error && <span className="pm-muted">— {t.error}</span>}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
