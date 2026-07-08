"use client";

import { useState } from "react";
import CollectionsPanel from "./CollectionsPanel";
import HistoryPanel from "./HistoryPanel";
import type { Collection, HistoryEntry, SavedRequest } from "@/types";

export type SidebarTab = "collections" | "history";

interface LeftSidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  createCollectionOpen?: boolean;
  onCreateCollectionOpenChange?: (open: boolean) => void;
  collections: Collection[];
  history: HistoryEntry[];
  historySearch: string;
  showCollectionRunner?: boolean;
  onHistorySearch: (q: string) => void;
  onOpenRequest: (req: SavedRequest) => void;
  onCreateCollection: (name: string) => void;
  onUpdateCollection: (id: number, name: string) => void;
  onDeleteCollection: (id: number) => void;
  onCreateFolder: (collectionId: number, name: string) => void;
  onUpdateFolder: (folderId: number, name: string) => void;
  onDeleteFolder: (folderId: number) => void;
  onDeleteRequest: (requestId: number) => void;
  onImportCollection: (file: File) => void;
  onExportCollection: (col: Collection) => void;
  onRunCollection?: (col: Collection) => void;
  onOpenHistory: (entry: HistoryEntry) => void;
  onDeleteHistory: (id: number) => void;
  onClearHistory: () => void;
}

export default function LeftSidebar({
  activeTab,
  onTabChange,
  createCollectionOpen,
  onCreateCollectionOpenChange,
  collections,
  history,
  historySearch,
  showCollectionRunner,
  onHistorySearch,
  onOpenRequest,
  onCreateCollection,
  onUpdateCollection,
  onDeleteCollection,
  onCreateFolder,
  onUpdateFolder,
  onDeleteFolder,
  onDeleteRequest,
  onImportCollection,
  onExportCollection,
  onRunCollection,
  onOpenHistory,
  onDeleteHistory,
  onClearHistory,
}: LeftSidebarProps) {
  return (
    <aside className="pm-sidebar flex h-full shrink-0 flex-col border-r">
      <div className="flex border-b border-[var(--pm-border)]">
        <button
          type="button"
          className={`pm-sidebar-tab ${activeTab === "collections" ? "active" : ""}`}
          onClick={() => onTabChange("collections")}
        >
          Collections
        </button>
        <button
          type="button"
          className={`pm-sidebar-tab ${activeTab === "history" ? "active" : ""}`}
          onClick={() => onTabChange("history")}
        >
          History
        </button>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        {activeTab === "collections" ? (
          <CollectionsPanel
            embedded
            createOpen={createCollectionOpen}
            onCreateOpenChange={onCreateCollectionOpenChange}
            collections={collections}
            showCollectionRunner={showCollectionRunner}
            onOpenRequest={onOpenRequest}
            onCreateCollection={onCreateCollection}
            onUpdateCollection={onUpdateCollection}
            onDeleteCollection={onDeleteCollection}
            onCreateFolder={onCreateFolder}
            onUpdateFolder={onUpdateFolder}
            onDeleteFolder={onDeleteFolder}
            onDeleteRequest={onDeleteRequest}
            onImportCollection={onImportCollection}
            onExportCollection={onExportCollection}
            onRunCollection={onRunCollection}
          />
        ) : (
          <HistoryPanel
            embedded
            history={history}
            historySearch={historySearch}
            onHistorySearch={onHistorySearch}
            onOpenHistory={onOpenHistory}
            onDeleteHistory={onDeleteHistory}
            onClearHistory={onClearHistory}
          />
        )}
      </div>
    </aside>
  );
}
