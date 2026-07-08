import { z } from "zod";
import { authConfigSchema, bodySchema } from "../../common/schemas/request-parts.js";

export const executeSchema = z.object({
  requestId: z.string().optional(),
  collectionId: z.string().optional(),
  environmentId: z.string().optional(),
  workspaceId: z.string(),
  localVariables: z.record(z.string()).optional(),
  request: z
    .object({
      method: z.string(),
      url: z.string(),
      headers: z.array(z.object({ key: z.string(), value: z.string(), enabled: z.boolean().default(true) })).optional(),
      params: z.array(z.object({ key: z.string(), value: z.string(), enabled: z.boolean().default(true) })).optional(),
      body: bodySchema.optional(),
      authConfig: authConfigSchema.nullable().optional(),
    })
    .optional(),
  mode: z.enum(["sync", "async"]).default("sync"),
});

export const runCollectionSchema = z.object({
  environmentId: z.string().optional(),
  iterationCount: z.number().int().min(1).default(1),
  delayMs: z.number().int().min(0).default(0),
  dataFile: z.object({ format: z.string(), rows: z.array(z.record(z.string())) }).optional(),
  stopOnFailure: z.boolean().default(false),
  subset: z.object({ folderIds: z.array(z.string()).optional(), requestIds: z.array(z.string()).optional() }).optional(),
  mode: z.enum(["sync", "async"]).default("sync"),
});
