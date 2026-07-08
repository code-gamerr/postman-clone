"use client";

import { Collection, SavedRequest } from "@/types";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Folder,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { METHOD_COLORS } from "@/lib/utils";
import Modal from "./Modal";

interface CollectionsPanelProps {
  embedded?: boolean;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
  collections: Collection[];
  showCollectionRunner?: boolean;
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
}

export default function CollectionsPanel({
  embedded = false,
  createOpen: createOpenProp,
  onCreateOpenChange,
  collections,
  showCollectionRunner,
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
}: CollectionsPanelProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [createOpenInternal, setCreateOpenInternal] = useState(false);
  const createOpen = createOpenProp ?? createOpenInternal;
  const setCreateOpen = (open: boolean) => {
    onCreateOpenChange?.(open);
    if (createOpenProp === undefined) setCreateOpenInternal(open);
  };
  const [newCollectionName, setNewCollectionName] = useState("");
  const [search, setSearch] = useState("");
  const [renameTarget, setRenameTarget] = useState<{ type: "collection" | "folder"; id: number; name: string } | null>(null);
  const [folderTarget, setFolderTarget] = useState<{ collectionId: number } | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggle = (key: string) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleCreate = () => {
    if (newCollectionName.trim()) {
      onCreateCollection(newCollectionName.trim());
      setNewCollectionName("");
      setCreateOpen(false);
    }
  };

  const handleCreateFolder = () => {
    if (folderTarget && newFolderName.trim()) {
      onCreateFolder(folderTarget.collectionId, newFolderName.trim());
      setNewFolderName("");
      setFolderTarget(null);
    }
  };

  const handleRename = () => {
    if (!renameTarget || !renameTarget.name.trim()) return;
    if (renameTarget.type === "collection") {
      onUpdateCollection(renameTarget.id, renameTarget.name.trim());
    } else {
      onUpdateFolder(renameTarget.id, renameTarget.name.trim());
    }
    setRenameTarget(null);
  };

  const filtered = collections.filter(
    (c) => !search || c.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className={embedded ? "flex h-full flex-col" : "pm-sidebar flex h-full w-[300px] shrink-0 flex-col border-r"}>
      <div className="flex items-center justify-between border-b border-[var(--pm-border)] px-3 py-2">
        {!embedded && <h2 className="text-sm font-semibold">Collections</h2>}
        {embedded && <span className="text-xs font-medium pm-muted">My Collections</span>}
        <div className="flex items-center gap-1">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="pm-muted hover:text-[var(--pm-orange)]"
            title="Import collection"
          >
            <Upload size={16} />
          </button>
          <button onClick={() => setCreateOpen(true)} className="pm-muted hover:text-[var(--pm-orange)]" title="New Collection">
            <Plus size={16} />
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportCollection(file);
            e.target.value = "";
          }}
        />
      </div>

      <div className="px-3 py-2">
        <div className="relative">
          <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 pm-muted" />
          <input
            className="pm-input w-full py-1 pl-7 pr-2 text-xs"
            placeholder="Search collections"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {filtered.map((col) => {
          const colKey = `col-${col.id}`;
          const isOpen = expanded[colKey] !== false;
          return (
            <div key={col.id} className="mb-0.5">
              <div className="group flex items-center rounded px-1 py-1 pm-hover">
                <button onClick={() => toggle(colKey)} className="p-0.5 pm-muted">
                  {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                <span className="ml-1 flex-1 truncate text-xs font-medium">{col.name}</span>
                <button
                  onClick={() => setFolderTarget({ collectionId: col.id })}
                  className="hidden p-0.5 pm-muted group-hover:block hover:text-[var(--pm-orange)]"
                  title="New folder"
                >
                  <FolderPlus size={12} />
                </button>
                {showCollectionRunner && onRunCollection && (
                  <button
                    onClick={() => onRunCollection(col)}
                    className="hidden p-0.5 pm-muted group-hover:block hover:text-[var(--pm-orange)]"
                    title="Run collection"
                  >
                    <Play size={12} />
                  </button>
                )}
                <button
                  onClick={() => onExportCollection(col)}
                  className="hidden p-0.5 pm-muted group-hover:block hover:text-[var(--pm-text)]"
                  title="Export collection"
                >
                  <Download size={12} />
                </button>
                <button
                  onClick={() => setRenameTarget({ type: "collection", id: col.id, name: col.name })}
                  className="hidden p-0.5 pm-muted group-hover:block hover:text-[var(--pm-text)]"
                  title="Rename collection"
                >
                  <Pencil size={12} />
                </button>
                <button
                  onClick={() => onDeleteCollection(col.id)}
                  className="hidden p-0.5 pm-muted group-hover:block hover:text-[var(--pm-error)]"
                  title="Delete collection"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              {isOpen && (
                <div className="ml-3 border-l border-[var(--pm-border-subtle)] pl-1">
                  {col.requests.map((req) => (
                    <RequestItem key={req.id} req={req} onOpen={onOpenRequest} onDelete={onDeleteRequest} />
                  ))}
                  {col.folders.map((folder) => {
                    const folderKey = `folder-${folder.id}`;
                    const folderOpen = expanded[folderKey] !== false;
                    return (
                      <div key={folder.id}>
                        <div className="group flex items-center rounded px-1 py-1 pm-hover">
                          <button onClick={() => toggle(folderKey)} className="p-0.5 pm-muted">
                            {folderOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                          </button>
                          <Folder size={12} className="ml-1 pm-muted" />
                          <span className="ml-1 flex-1 truncate text-xs">{folder.name}</span>
                          <button
                            onClick={() => setRenameTarget({ type: "folder", id: folder.id, name: folder.name })}
                            className="hidden p-0.5 pm-muted group-hover:block hover:text-[var(--pm-text)]"
                            title="Rename folder"
                          >
                            <Pencil size={11} />
                          </button>
                          <button
                            onClick={() => onDeleteFolder(folder.id)}
                            className="hidden p-0.5 pm-muted group-hover:block hover:text-[var(--pm-error)]"
                            title="Delete folder"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                        {folderOpen &&
                          folder.requests.map((req) => (
                            <div key={req.id} className="ml-4">
                              <RequestItem req={req} onOpen={onOpenRequest} onDelete={onDeleteRequest} />
                            </div>
                          ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="px-2 py-4 text-center text-xs pm-muted">No collections yet. Create one or import a Postman collection.</p>
        )}
      </div>

      <Modal
        open={createOpen}
        title="Create Collection"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button className="pm-btn pm-btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button className="pm-btn pm-btn-primary" onClick={handleCreate}>Create</button>
          </>
        }
      >
        <input
          className="pm-input"
          placeholder="Collection name"
          value={newCollectionName}
          onChange={(e) => setNewCollectionName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
        />
      </Modal>

      <Modal
        open={!!folderTarget}
        title="Create Folder"
        onClose={() => setFolderTarget(null)}
        footer={
          <>
            <button className="pm-btn pm-btn-secondary" onClick={() => setFolderTarget(null)}>Cancel</button>
            <button className="pm-btn pm-btn-primary" onClick={handleCreateFolder}>Create</button>
          </>
        }
      >
        <input
          className="pm-input"
          placeholder="Folder name"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
        />
      </Modal>

      <Modal
        open={!!renameTarget}
        title={renameTarget?.type === "collection" ? "Rename Collection" : "Rename Folder"}
        onClose={() => setRenameTarget(null)}
        footer={
          <>
            <button className="pm-btn pm-btn-secondary" onClick={() => setRenameTarget(null)}>Cancel</button>
            <button className="pm-btn pm-btn-primary" onClick={handleRename}>Save</button>
          </>
        }
      >
        <input
          className="pm-input"
          value={renameTarget?.name ?? ""}
          onChange={(e) => setRenameTarget((t) => (t ? { ...t, name: e.target.value } : null))}
          onKeyDown={(e) => e.key === "Enter" && handleRename()}
        />
      </Modal>
    </div>
  );
}

function RequestItem({
  req,
  onOpen,
  onDelete,
}: {
  req: SavedRequest;
  onOpen: (r: SavedRequest) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="group flex items-center rounded px-1 py-0.5 pm-hover">
      <button onClick={() => onOpen(req)} className="flex min-w-0 flex-1 items-center gap-2 px-1 text-left">
        <span className="w-8 shrink-0 text-[10px] font-bold" style={{ color: METHOD_COLORS[req.method] || "#666" }}>
          {req.method}
        </span>
        <span className="truncate text-xs">{req.name}</span>
      </button>
      <button
        onClick={() => onDelete(req.id)}
        className="hidden shrink-0 p-0.5 pm-muted group-hover:block hover:text-[var(--pm-error)]"
        title="Delete request"
      >
        <Trash2 size={11} />
      </button>
    </div>
  );
}
