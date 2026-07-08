import { z } from "zod";

export const keyValueRowSchema = z.object({
  key: z.string(),
  value: z.string(),
  description: z.string().optional(),
  enabled: z.boolean().default(true),
});

export const variableSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
  isSecret: z.boolean().default(false),
  description: z.string().optional(),
});

export const bodySchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("none") }),
  z.object({
    mode: z.literal("raw"),
    content: z.string().default(""),
    language: z.enum(["json", "xml", "text", "javascript", "html"]).default("json"),
  }),
  z.object({
    mode: z.literal("urlencoded"),
    params: z.array(keyValueRowSchema).default([]),
  }),
  z.object({
    mode: z.literal("form-data"),
    params: z
      .array(
        z.object({
          key: z.string(),
          value: z.string().optional(),
          type: z.enum(["text", "file"]).default("text"),
          fileRef: z.string().optional(),
          enabled: z.boolean().default(true),
        }),
      )
      .default([]),
  }),
  z.object({
    mode: z.literal("binary"),
    fileRef: z.string(),
    fileName: z.string(),
    contentType: z.string(),
  }),
  z.object({
    mode: z.literal("graphql"),
    query: z.string().default(""),
    variables: z.string().default("{}"),
  }),
]);

export const authConfigSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("noauth") }),
  z.object({ type: z.literal("basic"), username: z.string(), password: z.string() }),
  z.object({ type: z.literal("bearer"), token: z.string() }),
  z.object({
    type: z.literal("apikey"),
    key: z.string(),
    value: z.string(),
    in: z.enum(["header", "query"]),
  }),
  z.object({
    type: z.literal("oauth2"),
    grantType: z.enum(["client_credentials", "authorization_code", "password"]),
    accessTokenUrl: z.string(),
    clientId: z.string(),
    clientSecret: z.string(),
    scope: z.string().optional(),
    callbackUrl: z.string().optional(),
    accessToken: z.string().optional(),
    expiresAt: z.string().optional(),
    refreshToken: z.string().optional(),
  }),
  z.object({
    type: z.literal("digest"),
    username: z.string(),
    password: z.string(),
    realm: z.string().optional(),
  }),
  z.object({
    type: z.literal("awsv4"),
    accessKey: z.string(),
    secretKey: z.string(),
    sessionToken: z.string().optional(),
    region: z.string(),
    service: z.string(),
  }),
  z.object({
    type: z.literal("hawk"),
    authId: z.string(),
    authKey: z.string(),
    algorithm: z.enum(["sha256", "sha1"]),
  }),
  z.object({
    type: z.literal("ntlm"),
    username: z.string(),
    password: z.string(),
    domain: z.string(),
  }),
]);

export type BodyInput = z.infer<typeof bodySchema>;
export type AuthConfigInput = z.infer<typeof authConfigSchema>;
