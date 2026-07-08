"use client";

import { useCallback, useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { ChevronDown, Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import { LEGACY_API, USE_ARCFLOW_RUNNER } from "@/lib/api/config";
import { importPostmanCollection } from "@/lib/import-collection";
import { collectionToPostmanV2, downloadJson, parsePostmanCollection } from "@/lib/postman-collection";import {
  Collection,
  Environment,
  HistoryEntry,
  RequestTab,
  RunResponse,
  SavedRequest,
  CollectionRunResult,
} from "@/types";
import { createNewTab, historyToTab, METHOD_COLORS, savedRequestToTab } from "@/lib/utils";
import { useRequestDrafts } from "@/lib/hooks/use-request-drafts";
import { IconRail, PlaceholderPanel, RailSection, TopHeader } from "./AppShell";
import LeftSidebar, { SidebarTab } from "./LeftSidebar";
import EnvironmentsPanel from "./EnvironmentsPanel";
import RequestBar from "./RequestBar";
import RequestBuilder from "./RequestBuilder";
import ResponseViewer from "./ResponseViewer";
import Modal from "./Modal";
import CollectionRunnerModal from "./CollectionRunnerModal";
import PostmanLogo from "./PostmanLogo";

const PLACEHOLDER_SECTIONS: RailSection[] = ["mocks", "monitors", "flows", "api-network"];

const PLACEHOLDER_TITLES: Record<string, string> = {
  mocks: "Mock Servers",
  monitors: "Monitors",
  flows: "Flows",
  "api-network": "API Network",
};

export default function Workspace() {
  const [railSection, setRailSection] = useState<RailSection>("collections");
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("collections");
  const [createCollectionOpen, setCreateCollectionOpen] = useState(false);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historySearch, setHistorySearch] = useState("");
  const [tabs, setTabs] = useState<RequestTab[]>([createNewTab()]);
  const [activeTabId, setActiveTabId] = useState(tabs[0].id);
  const [response, setResponse] = useState<RunResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [splitPos, setSplitPos] = useState(52);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveCollectionId, setSaveCollectionId] = useState<number | null>(null);
  const [saveFolderId, setSaveFolderId] = useState<number | null>(null);
  const [saveName, setSaveName] = useState("");  const [runnerOpen, setRunnerOpen] = useState(false);
  const [runnerLoading, setRunnerLoading] = useState(false);
  const [runnerResult, setRunnerResult] = useState<CollectionRunResult | null>(null);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const activeEnvironment = environments.find((e) => e.is_active) || null;

  const loadData = useCallback(async () => {
    try {
      const [cols, envs, hist] = await Promise.all([
        api.collections.list(),
        api.environments.list(),
        api.history.list(historySearch || undefined),
      ]);
      setCollections(cols);
      setEnvironments(envs);
      setHistory(hist);
    } catch {
      toast.error("Failed to load data. Is the backend running?");
    }
  }, [historySearch]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    document.body.classList.add("workspace-body");
    return () => document.body.classList.remove("workspace-body");
  }, []);
  useRequestDrafts(tabs, activeTabId, (savedTabs, savedActive) => {
    setTabs(savedTabs);
    setActiveTabId(savedActive);
  });

  const updateTab = (id: string, updates: Partial<RequestTab>) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  };

  const addTab = (tab?: RequestTab) => {
    const newTab = tab || createNewTab();
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    setResponse(null);
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) return;
    const idx = tabs.findIndex((t) => t.id === id);
    const next = tabs.filter((t) => t.id !== id);
    setTabs(next);
    if (activeTabId === id) setActiveTabId(next[Math.max(0, idx - 1)].id);
  };

  const handleSend = useCallback(async () => {
    if (!activeTab.url.trim()) { toast.error("Please enter a URL"); return; }
    setLoading(true);
    setResponse(null);
    try {
      const result = await api.run({
        method: activeTab.method,
        url: activeTab.url,
        headers: activeTab.headers.filter((h) => h.key),
        query_params: activeTab.queryParams.filter((p) => p.key),
        body_type: activeTab.bodyType,
        body: activeTab.body,
        auth: {
          type: activeTab.authType,
          token: activeTab.auth.token || "",
          username: activeTab.auth.username || "",
          password: activeTab.auth.password || "",
        },
        environment_id: activeEnvironment?.id || null,
        pre_script: activeTab.preScript,
        test_script: activeTab.testScript,
      }, activeEnvironment);
      setResponse(result);
      setHistory(await api.history.list());
      toast.success("Request sent");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }, [activeTab, activeEnvironment]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleSend();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSend]);
  const handleRunCollection = async (col: Collection) => {
    if (!USE_ARCFLOW_RUNNER) {
      toast.error("Enable NEXT_PUBLIC_USE_ARCFLOW_RUNNER=true for collection runs");
      return;
    }
    setRunnerOpen(true);
    setRunnerLoading(true);
    setRunnerResult(null);
    try {
      const vars = activeEnvironment
        ? Object.fromEntries(
            activeEnvironment.variables.filter((v) => v.enabled && v.key).map((v) => [v.key, v.value]),
          )
        : undefined;
      const result = await api.runCollection(col, { variables: vars });
      setRunnerResult(result);
      toast.success(`Collection run complete — ${result.summary.tests_passed}/${result.summary.tests_total} tests passed`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Collection run failed");
      setRunnerOpen(false);
    } finally {
      setRunnerLoading(false);
    }
  };

  const handleSave = () => {
    setSaveName(activeTab.name);
    setSaveCollectionId(activeTab.collectionId ?? collections[0]?.id ?? null);
    setSaveFolderId(null);
    setSaveModalOpen(true);
  };

  const saveTargetCollection = collections.find((c) => c.id === saveCollectionId);

  const confirmSave = async () => {
    if (!saveCollectionId || !saveName.trim()) return;
    try {
      const payload = {
        name: saveName,
        folder_id: saveFolderId,
        method: activeTab.method,
        url: activeTab.url,
        headers: activeTab.headers.filter((h) => h.key),
        query_params: activeTab.queryParams.filter((p) => p.key),
        body_type: activeTab.bodyType,
        body: activeTab.body,
        auth_type: activeTab.authType,
        auth: activeTab.auth,
      };
      if (activeTab.savedRequestId) {
        await api.collections.updateRequest(activeTab.savedRequestId, payload);
        updateTab(activeTabId, { name: saveName, collectionId: saveCollectionId, isDirty: false });
      } else {
        const saved = await api.collections.createRequest(saveCollectionId, payload);
        updateTab(activeTabId, { savedRequestId: saved.id, collectionId: saveCollectionId, name: saveName, isDirty: false });
      }
      toast.success("Request saved");
      setSaveModalOpen(false);
      loadData();
    } catch {
      toast.error("Failed to save request");
    }
  };

  const handleImportCollection = async (file: File) => {
    try {
      const text = await file.text();
      const payload = parsePostmanCollection(JSON.parse(text));
      await importPostmanCollection(payload);
      toast.success(`Imported "${payload.name}"`);
      loadData();
    } catch {
      toast.error("Invalid Postman collection file");
    }
  };

  const handleExportCollection = (col: Collection) => {
    downloadJson(`${col.name.replace(/\s+/g, "-").toLowerCase()}.postman_collection.json`, collectionToPostmanV2(col));
    toast.success("Collection exported");
  };
  const handleOpenRequest = (req: SavedRequest) => addTab(savedRequestToTab(req));

  const handleOpenHistory = (entry: HistoryEntry) => {
    addTab(historyToTab(entry));
    if (entry.response_status) {
      setResponse({
        status: entry.response_status,
        headers: entry.response_headers,
        body: entry.response_body,
        time_ms: entry.response_time_ms,
        size: entry.response_size,
        error: entry.error,
        history_id: entry.id,
      });
    }
  };

  const handleActivateEnv = async (id: number) => {
    try {
      if (id === 0) {
        await fetch(`${LEGACY_API}/api/environments/deactivate`, { method: "POST" });      } else {
        await api.environments.activate(id);
      }
      loadData();
    } catch {
      toast.error("Failed to switch environment");
    }
  };

  const renderSidePanel = () => {
    if (PLACEHOLDER_SECTIONS.includes(railSection)) {
      return <PlaceholderPanel title={PLACEHOLDER_TITLES[railSection]} />;
    }
    if (railSection === "environments") {
      return (
        <EnvironmentsPanel
          environments={environments}
          activeEnvironment={activeEnvironment}
          onActivate={handleActivateEnv}
          onCreate={async (name, vars) => { await api.environments.create({ name, variables: vars }); toast.success("Environment created"); loadData(); }}
          onUpdate={async (id, name, vars) => { await api.environments.update(id, { name, variables: vars }); toast.success("Environment updated"); loadData(); }}
          onDelete={async (id) => { if (confirm("Delete environment?")) { await api.environments.delete(id); toast.success("Deleted"); loadData(); } }}
        />
      );
    }
    return (
      <LeftSidebar
        activeTab={sidebarTab}
        onTabChange={setSidebarTab}
        createCollectionOpen={createCollectionOpen}
        onCreateCollectionOpenChange={setCreateCollectionOpen}
        collections={collections}
        history={history}
        historySearch={historySearch}
        showCollectionRunner={USE_ARCFLOW_RUNNER}
        onHistorySearch={setHistorySearch}
        onOpenRequest={handleOpenRequest}
        onCreateCollection={async (name) => { await api.collections.create({ name }); toast.success("Collection created"); loadData(); }}
        onUpdateCollection={async (id, name) => { await api.collections.update(id, { name }); toast.success("Collection renamed"); loadData(); }}
        onDeleteCollection={async (id) => {
          if (!confirm("Delete collection?")) return;
          await api.collections.delete(id);
          toast.success("Collection deleted");
          loadData();
        }}
        onCreateFolder={async (collectionId, name) => { await api.collections.createFolder(collectionId, { name }); toast.success("Folder created"); loadData(); }}
        onUpdateFolder={async (folderId, name) => { await api.collections.updateFolder(folderId, { name }); toast.success("Folder renamed"); loadData(); }}
        onDeleteFolder={async (folderId) => {
          if (!confirm("Delete folder and its requests?")) return;
          await api.collections.deleteFolder(folderId);
          toast.success("Folder deleted");
          loadData();
        }}
        onDeleteRequest={async (requestId) => {
          if (!confirm("Delete saved request?")) return;
          await api.collections.deleteRequest(requestId);
          toast.success("Request deleted");
          loadData();
        }}
        onImportCollection={handleImportCollection}
        onExportCollection={handleExportCollection}
        onRunCollection={handleRunCollection}
        onOpenHistory={handleOpenHistory}
        onDeleteHistory={async (id) => {
          await api.history.delete(id);
          setHistory((prev) => prev.filter((h) => h.id !== id));
          toast.success("History entry deleted");
        }}
        onClearHistory={async () => {
          if (!confirm("Clear all history?")) return;
          await api.history.clear();
          setHistory([]);
          toast.success("History cleared");
        }}
      />
    );
  };

  return (
    <div className="flex h-screen flex-col">
      <Toaster position="top-right" toastOptions={{ style: { background: "#333", color: "#e0e0e0", border: "1px solid #484848" } }} />
      <TopHeader
        onNewRequest={() => addTab()}
        onNewCollection={() => {
          setRailSection("collections");
          setSidebarTab("collections");
          setCreateCollectionOpen(true);
        }}
      />
      <div className="flex flex-1 overflow-hidden">
        <IconRail
          active={railSection}
          onChange={(section) => {
            setRailSection(section);
            if (section === "collections") setSidebarTab("collections");
          }}
        />
        {renderSidePanel()}

        <main className="flex flex-1 flex-col overflow-hidden">
          {/* Request tabs */}
          <div className="pm-tabbar flex items-center overflow-x-auto border-b">
            {tabs.map((tab) => (
              <div
                key={tab.id}
                className={`pm-tab-item group flex max-w-[220px] shrink-0 cursor-pointer items-center gap-1.5 border-r px-3 py-2 text-xs ${tab.id === activeTabId ? "active" : ""}`}
                onClick={() => setActiveTabId(tab.id)}
              >
                <span className="font-bold" style={{ color: METHOD_COLORS[tab.method] }}>{tab.method}</span>
                <span className="truncate">{tab.name}{tab.isDirty ? " •" : ""}</span>
                {tabs.length > 1 && (
                  <button onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }} className="ml-1 hidden pm-muted group-hover:block hover:text-[var(--pm-text)]">
                    <X size={11} />
                  </button>
                )}
              </div>
            ))}
            <button onClick={() => addTab()} className="shrink-0 px-3 py-2 pm-muted hover:text-[var(--pm-orange)]">
              <Plus size={15} />
            </button>
          </div>

          {/* Breadcrumb */}
          <div className="flex items-center gap-1 border-b border-[var(--pm-border)] px-4 py-1.5 text-[11px] pm-muted">
            <span>{activeTab.name}</span>
            <ChevronDown size={10} />
          </div>

          <RequestBar
            tab={activeTab}
            loading={loading}
            environments={environments}
            activeEnvironment={activeEnvironment}
            onMethodChange={(m) => updateTab(activeTabId, { method: m, isDirty: true })}
            onUrlChange={(url) => updateTab(activeTabId, { url, isDirty: true })}
            onSend={handleSend}
            onSave={handleSave}
            onActivateEnv={handleActivateEnv}
            onCreateEnv={async (name, vars) => { await api.environments.create({ name, variables: vars }); toast.success("Environment created"); loadData(); }}
            onUpdateEnv={async (id, name, vars) => { await api.environments.update(id, { name, variables: vars }); toast.success("Environment updated"); loadData(); }}
          />

          {/* Request / Response split */}
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex items-center border-b border-[var(--pm-border)] px-4 py-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide pm-muted">Request</span>
            </div>
            <div style={{ height: `${splitPos}%` }} className="overflow-hidden">
              <RequestBuilder tab={activeTab} onChange={(u) => updateTab(activeTabId, u)} />
            </div>
            <div
              className="pm-splitter h-[3px] cursor-row-resize"
              onMouseDown={(e) => {
                const startY = e.clientY;
                const startPos = splitPos;
                const onMove = (ev: MouseEvent) => {
                  const container = (e.target as HTMLElement).parentElement;
                  if (!container) return;
                  const delta = ((ev.clientY - startY) / container.clientHeight) * 100;
                  setSplitPos(Math.min(75, Math.max(25, startPos + delta)));
                };
                const onUp = () => { document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
                document.addEventListener("mousemove", onMove);
                document.addEventListener("mouseup", onUp);
              }}
            />
            <div className="flex items-center border-b border-t border-[var(--pm-border)] px-4 py-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide pm-muted">Response</span>
            </div>
            <div style={{ height: `${100 - splitPos}%` }} className="overflow-hidden">
              <ResponseViewer response={response} loading={loading} />
            </div>
          </div>
        </main>
      </div>

      {/* Status bar */}
      <footer className="pm-status-bar flex h-7 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <PostmanLogo size={14} />
          <span>Online</span>
        </div>
        <span>{activeEnvironment ? `Environment: ${activeEnvironment.name}` : "No Environment"}</span>
      </footer>

      <CollectionRunnerModal
        open={runnerOpen}
        onClose={() => setRunnerOpen(false)}
        running={runnerLoading}
        result={runnerResult}
      />

      <Modal open={saveModalOpen} title="Save Request" onClose={() => setSaveModalOpen(false)}
        footer={<><button className="pm-btn pm-btn-secondary" onClick={() => setSaveModalOpen(false)}>Cancel</button><button className="pm-btn pm-btn-primary" onClick={confirmSave}>Save</button></>}>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs pm-muted">Request name</label>
            <input className="pm-input" value={saveName} onChange={(e) => setSaveName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs pm-muted">Collection</label>
            <select
              className="pm-select w-full"
              value={saveCollectionId || ""}
              onChange={(e) => {
                setSaveCollectionId(Number(e.target.value));
                setSaveFolderId(null);
              }}
            >
              {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {saveTargetCollection && saveTargetCollection.folders.length > 0 && (
            <div>
              <label className="mb-1 block text-xs pm-muted">Folder (optional)</label>
              <select
                className="pm-select w-full"
                value={saveFolderId ?? ""}
                onChange={(e) => setSaveFolderId(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">No folder</option>
                {saveTargetCollection.folders.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
          )}        </div>
      </Modal>
    </div>
  );
}
