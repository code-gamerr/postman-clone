"use client";

import { KeyValueRow } from "@/types";
import { createEmptyRow } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";

interface KeyValueTableProps {
  rows: KeyValueRow[];
  onChange: (rows: KeyValueRow[]) => void;
  showDescription?: boolean;
}

export default function KeyValueTable({ rows, onChange, showDescription = false }: KeyValueTableProps) {
  const updateRow = (index: number, field: keyof KeyValueRow, value: string | boolean) => {
    const next = [...rows];
    next[index] = { ...next[index], [field]: value };
    onChange(next);
  };

  const addRow = () => onChange([...rows, createEmptyRow()]);

  const removeRow = (index: number) => {
    const next = rows.filter((_, i) => i !== index);
    onChange(next.length ? next : [createEmptyRow()]);
  };

  return (
    <div>
      <table className="pm-kv-table">
        <thead>
          <tr>
            <th style={{ width: 40 }}></th>
            <th>Key</th>
            <th>Value</th>
            {showDescription && <th>Description</th>}
            <th style={{ width: 40 }}></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <td>
                <input
                  type="checkbox"
                  checked={row.enabled}
                  onChange={(e) => updateRow(index, "enabled", e.target.checked)}
                />
              </td>
              <td>
                <input
                  type="text"
                  value={row.key}
                  placeholder="Key"
                  onChange={(e) => updateRow(index, "key", e.target.value)}
                />
              </td>
              <td>
                <input
                  type="text"
                  value={row.value}
                  placeholder="Value"
                  onChange={(e) => updateRow(index, "value", e.target.value)}
                />
              </td>
              {showDescription && (
                <td>
                  <input
                    type="text"
                    value={row.description || ""}
                    placeholder="Description"
                    onChange={(e) => updateRow(index, "description", e.target.value)}
                  />
                </td>
              )}
              <td>
                <button
                  onClick={() => removeRow(index)}
                  className="p-1 pm-muted hover:text-[var(--pm-error)]"
                  title="Remove"
                >
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={addRow} className="mt-2 flex items-center gap-1 text-xs text-[var(--pm-orange)] hover:underline">
        <Plus size={14} /> Add row
      </button>
    </div>
  );
}
