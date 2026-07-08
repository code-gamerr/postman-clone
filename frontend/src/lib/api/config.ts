/** API backend — FastAPI (assignment) + optional Arcflow NestJS runner */
export const LEGACY_API =
  process.env.NEXT_PUBLIC_LEGACY_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8000";
export const ARCFLOW_API = process.env.NEXT_PUBLIC_ARCFLOW_API_URL ?? "http://localhost:4000";
/** Use NestJS execution engine when true; collections still use legacy until migrated */
export const USE_ARCFLOW_RUNNER =
  process.env.NEXT_PUBLIC_USE_ARCFLOW_RUNNER === "true" ||
  process.env.NEXT_PUBLIC_USE_ARCFLOW_RUNNER === "1";
