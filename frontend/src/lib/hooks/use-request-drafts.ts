"use client";

import { useEffect } from "react";
import type { RequestTab } from "@/types";

const STORAGE_KEY = "arcflow-request-drafts";

export function loadDrafts(): RequestTab[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RequestTab[]) : null;
  } catch {
    return null;
  }
}

export function saveDrafts(tabs: RequestTab[], activeTabId: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ tabs, activeTabId }));
  } catch {
    /* quota exceeded — ignore */
  }
}

export function useRequestDrafts(
  tabs: RequestTab[],
  activeTabId: string,
  onRestore: (tabs: RequestTab[], activeTabId: string) => void,
) {
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const { tabs: saved, activeTabId: savedActive } = JSON.parse(raw) as {
        tabs: RequestTab[];
        activeTabId: string;
      };
      if (saved?.length) onRestore(saved, savedActive);
    } catch {
      /* ignore corrupt drafts */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restore once on mount
  }, []);

  useEffect(() => {
    saveDrafts(tabs, activeTabId);
  }, [tabs, activeTabId]);
}
