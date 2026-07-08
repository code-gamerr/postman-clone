import type { RequestTab } from "@/types";

export function tabToCurl(tab: RequestTab): string {
  const parts = [`curl -X ${tab.method}`];

  const url = tab.url.trim();
  if (!url) return "";

  const enabledHeaders = tab.headers.filter((h) => h.enabled && h.key);
  const enabledParams = tab.queryParams.filter((p) => p.enabled && p.key);

  let finalUrl = url;
  if (enabledParams.length > 0) {
    const qs = enabledParams.map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`).join("&");
    finalUrl += (url.includes("?") ? "&" : "?") + qs;
  }

  parts.push(`'${finalUrl}'`);

  for (const h of enabledHeaders) {
    parts.push(`-H '${h.key}: ${h.value.replace(/'/g, "'\\''")}'`);
  }

  if (tab.authType === "bearer" && tab.auth.token) {
    parts.push(`-H 'Authorization: Bearer ${tab.auth.token.replace(/'/g, "'\\''")}'`);
  } else if (tab.authType === "basic" && tab.auth.username) {
    const creds = btoa(`${tab.auth.username}:${tab.auth.password ?? ""}`);
    parts.push(`-H 'Authorization: Basic ${creds}'`);
  }

  if (tab.bodyType === "raw" && tab.body) {
    parts.push(`-d '${tab.body.replace(/'/g, "'\\''")}'`);
  } else if (tab.bodyType === "x-www-form-urlencoded" && tab.body) {
    try {
      const rows = JSON.parse(tab.body) as { key: string; value: string; enabled?: boolean }[];
      const body = rows.filter((r) => r.enabled !== false && r.key).map((r) => `${encodeURIComponent(r.key)}=${encodeURIComponent(r.value)}`).join("&");
      parts.push(`-d '${body}'`);
      parts.push(`-H 'Content-Type: application/x-www-form-urlencoded'`);
    } catch {
      /* ignore */
    }
  }

  return parts.join(" \\\n  ");
}
