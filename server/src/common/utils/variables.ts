export type KeyValueRow = {
  key: string;
  value: string;
  enabled?: boolean;
};

export function resolveVariables(text: string, variables: Record<string, string>): string {
  if (!text) return text;
  return text.replace(/\{\{([^}]+)\}\}/g, (_, key: string) => {
    const trimmed = key.trim();
    return variables[trimmed] ?? `{{${trimmed}}}`;
  });
}

export function resolveKeyValueRows(
  rows: KeyValueRow[],
  variables: Record<string, string>,
): KeyValueRow[] {
  return rows.map((row) => ({
    ...row,
    key: resolveVariables(row.key, variables),
    value: resolveVariables(row.value, variables),
  }));
}

export function buildUrlWithParams(baseUrl: string, params: KeyValueRow[]): string {
  const enabled = params.filter((p) => p.enabled !== false && p.key);
  if (!enabled.length) return baseUrl;

  const url = new URL(baseUrl);
  for (const param of enabled) {
    url.searchParams.set(param.key, param.value ?? "");
  }
  return url.toString();
}
