import { Registry, collectDefaultMetrics, Counter, Histogram } from "prom-client";

export const registry = new Registry();
collectDefaultMetrics({ register: registry });

export const executionLatency = new Histogram({
  name: "execution_latency_ms",
  help: "HTTP execution latency",
  registers: [registry],
});

export const ssrfBlockCount = new Counter({
  name: "ssrf_block_total",
  help: "SSRF blocks",
  registers: [registry],
});

export const rateLimitRejections = new Counter({
  name: "rate_limit_rejections_total",
  help: "Rate limit rejections",
  registers: [registry],
});
