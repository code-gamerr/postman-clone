import { z } from "zod";
import { authConfigSchema, bodySchema, keyValueRowSchema, variableSchema } from "../../common/schemas/request-parts.js";

export const createCollectionSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  variables: z.array(variableSchema).optional(),
  authConfig: authConfigSchema.optional(),
  preRequestScript: z.string().nullable().optional(),
  testScript: z.string().nullable().optional(),
  order: z.number().optional(),
});

export const updateCollectionSchema = createCollectionSchema.partial();

export const createFolderSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  parentFolderId: z.string().nullable().optional(),
  authConfig: authConfigSchema.nullable().optional(),
  preRequestScript: z.string().nullable().optional(),
  testScript: z.string().nullable().optional(),
  order: z.number().optional(),
});

export const updateFolderSchema = createFolderSchema.partial();

const httpMethodSchema = z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);

const exampleSchema = z.object({
  name: z.string().min(1),
  statusCode: z.number().int(),
  headers: z.record(z.string()).optional(),
  body: z.unknown().optional(),
});

export const createRequestSchema = z.object({
  name: z.string().min(1).max(200),
  method: httpMethodSchema,
  url: z.string().default(""),
  folderId: z.string().nullable().optional(),
  params: z.array(keyValueRowSchema).optional(),
  headers: z.array(keyValueRowSchema).optional(),
  body: bodySchema.optional(),
  authConfig: authConfigSchema.nullable().optional(),
  preRequestScript: z.string().nullable().optional(),
  testScript: z.string().nullable().optional(),
  examples: z.array(exampleSchema).optional(),
  order: z.number().optional(),
});

export const updateRequestSchema = createRequestSchema.partial();

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type CreateFolderInput = z.infer<typeof createFolderSchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
