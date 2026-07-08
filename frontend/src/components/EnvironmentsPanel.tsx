"use client";

import { Environment } from "@/types";
import { Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import Modal from "./Modal";
import KeyValueTable from "./KeyValueTable";
import { createEmptyRow } from "@/lib/utils";

interface EnvironmentsPanelProps {
  environments: Environment[];
  activeEnvironment: Environment | null;
  onActivate: (id: number) => void;
  onCreate: (name: string, variables: { key: string; value: string; enabled: boolean }[]) => void;
  onUpdate: (id: number, name: string, variables: { key: string; value: string; enabled: boolean }[]) => void;
  onDelete: (id: number) => void;
}

export default function EnvironmentsPanel({
  environments,
  activeEnvironment,
  onActivate,
  onCreate,
  onUpdate,
  onDelete,
}: EnvironmentsPanelProps) {
  const [selectedId, setSelectedId] = useState<number | null>(environments[0]?.id ?? null);
  const [manageOpen, setManageOpen] = useState(false);
  const [editEnv, setEditEnv] = useState<Environment | null>(null);
  const [newName, setNewName] = useState("");
  const [vars, setVars] = useState([createEmptyRow()]);

  const selected = environments.find((e) => e.id === selectedId) || environments[0];

  const openCreate = () => {
    setEditEnv(null);
    setNewName("");
    setVars([createEmptyRow()]);
    setManageOpen(true);
  };

  const openEdit = (env: Environment) => {
    setEditEnv(env);
    setNewName(env.name);
    setVars(env.variables.length ? env.variables.map((v) => ({ ...v, description: "" })) : [createEmptyRow()]);
    setManageOpen(true);
  };

  const handleSave = () => {
    const variables = vars.filter((v) => v.key).map((v) => ({ key: v.key, value: v.value, enabled: v.enabled }));
    if (editEnv) onUpdate(editEnv.id, newName, variables);
    else onCreate(newName, variables);
    setManageOpen(false);
  };

  return (
    <aside className="pm-sidebar flex h-full w-[300px] shrink-0 flex-col border-r">
      <div className="flex items-center justify-between border-b border-[var(--pm-border)] px-4 py-2.5">
        <h2 className="text-sm font-semibold">Environments</h2>
        <button onClick={openCreate} className="pm-muted hover:text-[var(--pm-orange)]" title="Create environment">
          <Plus size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <button
          onClick={() => onActivate(0)}
          className={`flex w-full items-center gap-2 px-4 py-2 text-left text-xs pm-hover ${
            !activeEnvironment ? "border-l-2 border-[var(--pm-orange)] bg-[var(--pm-hover)]" : ""
          }`}
        >
          <span>No Environment</span>
          {!activeEnvironment && <Check size={12} className="ml-auto text-[var(--pm-orange)]" />}
        </button>
        {environments.map((env) => (
          <div
            key={env.id}
            className={`group flex items-center px-4 py-2 pm-hover ${
              env.is_active ? "border-l-2 border-[var(--pm-orange)] bg-[var(--pm-hover)]" : ""
            }`}
          >
            <button
              className="flex flex-1 items-center gap-2 text-left text-xs"
              onClick={() => { setSelectedId(env.id); onActivate(env.id); }}
            >
              <span className="truncate font-medium">{env.name}</span>
              {env.is_active && <Check size={12} className="text-[var(--pm-orange)]" />}
            </button>
            <button onClick={() => openEdit(env)} className="hidden px-1 text-[10px] pm-muted group-hover:block hover:text-[var(--pm-text)]">
              Edit
            </button>
            <button onClick={() => onDelete(env.id)} className="hidden p-0.5 pm-muted group-hover:block hover:text-[var(--pm-error)]">
              <Trash2 size={12} />
            </button>
          </div>
        ))}
      </div>

      {selected && (
        <div className="border-t border-[var(--pm-border)] p-4">
          <h3 className="mb-2 text-xs font-semibold pm-muted">{selected.name} — Variables</h3>
          {selected.variables.length === 0 ? (
            <p className="text-xs pm-muted">No variables</p>
          ) : (
            <div className="space-y-1">
              {selected.variables.map((v) => (
                <div key={v.id} className="flex justify-between text-xs">
                  <span className="font-mono text-[var(--pm-orange)]">{v.key}</span>
                  <span className="pm-muted truncate ml-2 max-w-[120px]">{v.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={manageOpen}
        title={editEnv ? "Edit Environment" : "Create Environment"}
        onClose={() => setManageOpen(false)}
        footer={
          <>
            <button className="pm-btn pm-btn-secondary" onClick={() => setManageOpen(false)}>Cancel</button>
            <button className="pm-btn pm-btn-primary" onClick={handleSave} disabled={!newName.trim()}>Save</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs pm-muted">Name</label>
            <input className="pm-input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Environment name" />
          </div>
          <div>
            <label className="mb-1 block text-xs pm-muted">Variables</label>
            <KeyValueTable rows={vars} onChange={setVars} />
          </div>
        </div>
      </Modal>
    </aside>
  );
}
