"use client";

import Editor from "@monaco-editor/react";
import { useThemeStore, resolveTheme } from "@/lib/stores/theme-store";

type MonacoEditorProps = {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  height?: string;
  readOnly?: boolean;
};

export default function MonacoEditor({
  value,
  onChange,
  language = "javascript",
  height = "200px",
  readOnly = false,
}: MonacoEditorProps) {
  const mode = useThemeStore((s) => s.mode);
  const theme = resolveTheme(mode) === "dark" ? "vs-dark" : "light";

  return (
    <div className="rounded border border-[var(--pm-border)] overflow-hidden">
      <Editor
        height={height}
        language={language}
        theme={theme}
        value={value}
        onChange={(v) => onChange(v ?? "")}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          fontFamily: "var(--font-mono), JetBrains Mono, monospace",
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          readOnly,
          wordWrap: "on",
          tabSize: 2,
        }}
      />
    </div>
  );
}
