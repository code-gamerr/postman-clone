import { isIPv4, isIPv6 } from "node:net";
import { lookup } from "node:dns/promises";
import { AppError } from "../common/errors.js";
import { ssrfBlockCount } from "../routes/metrics.js";

function ipv4ToInt(ip: string) {
  return ip.split(".").reduce((acc, octet) => (acc << 8) + Number(octet), 0) >>> 0;
}

function inRange(ip: string, cidr: string) {
  const [base, bitsStr] = cidr.split("/");
  const bits = Number(bitsStr);
  const ipInt = ipv4ToInt(ip);
  const baseInt = ipv4ToInt(base!);
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

function isDeniedIpv4(ip: string) {
  if (ip === "169.254.169.254") return true;
  if (inRange(ip, "127.0.0.0/8")) return true;
  if (inRange(ip, "10.0.0.0/8")) return true;
  if (inRange(ip, "172.16.0.0/12")) return true;
  if (inRange(ip, "192.168.0.0/16")) return true;
  if (inRange(ip, "169.254.0.0/16")) return true;
  return false;
}

function isDeniedIpv6(ip: string) {
  const lower = ip.toLowerCase();
  if (lower === "::1") return true;
  if (lower.startsWith("fe80:")) return true;
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
  if (lower.startsWith("::ffff:")) {
    const mapped = lower.slice("::ffff:".length);
    if (isIPv4(mapped)) return isDeniedIpv4(mapped);
  }
  return false;
}

export function isDeniedIp(ip: string) {
  if (isIPv4(ip)) return isDeniedIpv4(ip);
  if (isIPv6(ip)) return isDeniedIpv6(ip);
  return true;
}

export type ResolvedTarget = {
  hostname: string;
  port: number;
  family: 4 | 6;
  address: string;
};

export async function resolveAndValidateUrl(rawUrl: string, allowlist: string[] = []) {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError("VALIDATION_ERROR", "Invalid URL", 400);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new AppError("EXECUTION_BLOCKED_SSRF", "Only http and https URLs are allowed", 422);
  }

  const hostname = parsed.hostname;
  if (allowlist.includes(hostname)) {
    const records = await lookup(hostname, { all: true, verbatim: true });
    const first = records[0];
    if (!first) throw new AppError("UPSTREAM_TIMEOUT", "DNS resolution failed", 504);
    return {
      hostname,
      port: parsed.port ? Number(parsed.port) : parsed.protocol === "https:" ? 443 : 80,
      family: first.family === 6 ? 6 : 4,
      address: first.address,
    } satisfies ResolvedTarget;
  }

  const records = await lookup(hostname, { all: true, verbatim: true });
  if (records.length === 0) {
    throw new AppError("UPSTREAM_TIMEOUT", "DNS resolution failed", 504);
  }

  for (const record of records) {
    if (isDeniedIp(record.address)) {
      ssrfBlockCount.inc();
      throw new AppError(
        "EXECUTION_BLOCKED_SSRF",
        `Blocked request to restricted address: ${record.address}`,
        422,
      );
    }
  }

  const first = records[0]!;
  return {
    hostname,
    port: parsed.port ? Number(parsed.port) : parsed.protocol === "https:" ? 443 : 80,
    family: first.family === 6 ? 6 : 4,
    address: first.address,
  } satisfies ResolvedTarget;
}
