"use client";

import { Environment } from "@/types";
import { ChevronDown, Eye, Plus, Settings } from "lucide-react";
import { useState } from "react";
import Modal from "./Modal";
import KeyValueTable from "./KeyValueTable";
import { createEmptyRow } from "@/lib/utils";

interface EnvironmentSelectorProps {
  environments: Environment[];
  activeEnvironment: Environment | null;
  onActivate: (id: number) => void;
  onCreate: (name: string, variables: { key: string; value: string; enabled: boolean }[]) => void;
  onUpdate: (id: number, name: string, variables: { key: string; value: string; enabled: boolean }[]) => void;
}

export default function EnvironmentSelector({
  environments,
  activeEnvironment,
  onActivate,
  onCreate,
  onUpdate,
}: EnvironmentSelectorProps) {
  const [open, setOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [editEnv, setEditEnv] = useState<Environment | null>(null);
  const [newName, setNewName] = useState("");
  const [vars, setVars] = useState([createEmptyRow()]);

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
    const variables = vars
      .filter((v) => v.key)
      .map((v) => ({ key: v.key, value: v.value, enabled: v.enabled }));
    if (editEnv) {
      onUpdate(editEnv.id, newName, variables);
    } else {
      onCreate(newName, variables);
    }
    setManageOpen(false);
  };

  return (
    <>
      <div className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="pm-btn pm-btn-secondary flex items-center gap-2 px-3 py-1.5 text-xs"
        >
          <Eye size={14} className="text-[var(--pm-orange)]" />
          <span>{activeEnvironment?.name || "No Environment"}</span>
          <ChevronDown size={14} />
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <div className="pm-dropdown absolute left-0 top-full z-20 mt-1 w-56 rounded py-1 shadow-lg">
              <button
                onClick={() => { onActivate(0); setOpen(false); }}
                className="w-full px-3 py-2 text-left text-xs pm-hover"
              >
                No Environment
              </button>
              {environments.map((env) => (
                <button
                  key={env.id}
                  onClick={() => { onActivate(env.id); setOpen(false); }}
                  className={`w-full px-3 py-2 text-left text-xs pm-hover ${env.is_active ? "text-[var(--pm-orange)] font-medium" : ""}`}
                >
                  {env.name}
                </button>
              ))}
              <div className="mt-1 border-t border-[var(--pm-border)] pt-1">
                <button
                  onClick={() => { setOpen(false); openCreate(); }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs pm-hover"
                >
                  <Plus size={14} /> Create Environment
                </button>
                {environments.map((env) => (
                  <button
                    key={`edit-${env.id}`}
                    onClick={() => { setOpen(false); openEdit(env); }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-xs pm-hover"
                  >
                    <Settings size={14} /> Manage {env.name}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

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
    </>
  );
}
