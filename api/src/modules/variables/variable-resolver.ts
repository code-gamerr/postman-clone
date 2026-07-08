import { randomBytes, randomInt, randomUUID } from "node:crypto";

const DYNAMIC_GENERATORS: Record<string, () => string> = {
  guid: () => randomUUID(),
  timestamp: () => String(Math.floor(Date.now() / 1000)),
  isoTimestamp: () => new Date().toISOString(),
  randomInt: () => String(randomInt(0, 1000)),
  randomUUID: () => randomUUID(),
  randomEmail: () => `user_${randomBytes(4).toString("hex")}@example.com`,
  randomFirstName: () => pick(FIRST_NAMES),
  randomLastName: () => pick(LAST_NAMES),
  randomFullName: () => `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
  randomCity: () => pick(CITIES),
  randomIP: () =>
    `${randomInt(1, 255)}.${randomInt(0, 255)}.${randomInt(0, 255)}.${randomInt(1, 254)}`,
  randomColor: () => pick(COLORS),
};

const FIRST_NAMES = ["Alex", "Jordan", "Taylor", "Morgan", "Casey"];
const LAST_NAMES = ["Smith", "Johnson", "Lee", "Brown", "Garcia"];
const CITIES = ["New York", "London", "Tokyo", "Berlin", "Sydney"];
const COLORS = ["red", "blue", "green", "orange", "purple"];

function pick<T>(arr: T[]) {
  return arr[randomInt(0, arr.length)]!;
}

export function isDynamicVariable(key: string) {
  return key.startsWith("$");
}

export function resolveDynamicVariable(key: string) {
  const name = key.startsWith("$") ? key.slice(1) : key;
  const generator = DYNAMIC_GENERATORS[name];
  return generator ? generator() : undefined;
}

export type VariableMap = Map<string, string>;

export type VariableContext = {
  local?: VariableMap;
  environment?: VariableMap;
  collection?: VariableMap;
  global?: VariableMap;
  strict?: boolean;
};

export function buildVariableMap(entries: { key: string; value: string }[] = []) {
  const map = new Map<string, string>();
  for (const entry of entries) {
    if (entry.key) map.set(entry.key, entry.value);
  }
  return map;
}

export function resolveVariable(key: string, ctx: VariableContext): string | undefined {
  if (isDynamicVariable(key)) {
    const dynamic = resolveDynamicVariable(key);
    if (dynamic !== undefined) return dynamic;
  }

  if (ctx.local?.has(key)) return ctx.local.get(key);
  if (ctx.environment?.has(key)) return ctx.environment.get(key);
  if (ctx.collection?.has(key)) return ctx.collection.get(key);
  if (ctx.global?.has(key)) return ctx.global.get(key);
  return undefined;
}

const PLACEHOLDER_RE = /\{\{([^}]+)\}\}/g;

export function interpolateString(input: string, ctx: VariableContext): string {
  return input.replace(PLACEHOLDER_RE, (match, rawKey: string) => {
    const key = rawKey.trim();
    const dynamicFirst = isDynamicVariable(key) ? resolveDynamicVariable(key) : undefined;
    if (dynamicFirst !== undefined) return dynamicFirst;

    const value = resolveVariable(key, ctx);
    if (value !== undefined) return value;
    if (ctx.strict) throw new Error(`Unresolved variable: ${key}`);
    return match;
  });
}

export function interpolateValue<T>(value: T, ctx: VariableContext): T {
  if (typeof value === "string") return interpolateString(value, ctx) as T;
  if (Array.isArray(value)) return value.map((item) => interpolateValue(item, ctx)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = interpolateValue(v, ctx);
    }
    return out as T;
  }
  return value;
}
