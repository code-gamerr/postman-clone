import { z } from "zod";
import { variableSchema } from "../../common/schemas/request-parts.js";

export const createEnvironmentSchema = z.object({
  name: z.string().min(1).max(120),
  variables: z.array(variableSchema).optional(),
});

export const updateEnvironmentSchema = createEnvironmentSchema.partial();

export type CreateEnvironmentInput = z.infer<typeof createEnvironmentSchema>;
export type UpdateEnvironmentInput = z.infer<typeof updateEnvironmentSchema>;
