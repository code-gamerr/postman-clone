import { z } from "zod";
import "dotenv/config";

const configSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4100),
  WORKER_PORT: z.coerce.number().int().positive().default(4101),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  MONGODB_URI: z.string().min(1),
  REDIS_URL: z.string().min(1),
  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .string()
    .optional()
    .transform((v) => v === "true" || v === "1"),
  JWT_PRIVATE_KEY_PATH: z.string().min(1).optional(),
  JWT_PUBLIC_KEY_PATH: z.string().min(1).optional(),
  JWT_ACCESS_EXPIRES: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),
  ENCRYPTION_KEY_ID: z.string().min(1),
  ENCRYPTION_MASTER_KEY: z.string().min(16),
  APP_URL: z.string().url().default("http://localhost:4100"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  EXECUTION_CONNECT_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  EXECUTION_TOTAL_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  EXECUTION_MAX_REDIRECTS: z.coerce.number().int().min(0).default(10),
  EXECUTION_MAX_BODY_BYTES: z.coerce.number().int().positive().default(5_242_880),
  EXECUTION_SYNC_WAIT_MS: z.coerce.number().int().positive().default(25000),
  EXECUTION_MAX_CONCURRENT_PER_USER: z.coerce.number().int().positive().default(5),
  EXECUTION_MAX_CONCURRENT_PER_WORKSPACE: z.coerce.number().int().positive().default(20),
  SANDBOX_MEMORY_MB: z.coerce.number().int().positive().default(128),
  SANDBOX_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  RATE_LIMIT_API_PER_MIN: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_EXECUTE_PER_MIN: z.coerce.number().int().positive().default(60),
});

export type AppConfig = z.infer<typeof configSchema>;

function loadConfig(): AppConfig {
  const parsed = configSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid configuration:\n${issues}`);
  }
  return parsed.data;
}

export const config = loadConfig();
