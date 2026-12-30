import "server-only";
import { z } from "zod";

// Reject credentials, paths, queries and fragments before URL normalization.
const originSchema = z
  .string()
  .regex(/^https?:\/\/[^/?#@\\\s]+\/?$/i)
  .pipe(z.url())
  .transform((value) => new URL(value).origin);

const envSchema = z.object({
  APP_ORIGIN: originSchema.optional(),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  // Report only the setting names. Invalid values can contain credentials.
  const keys = result.error.issues.map((issue) => issue.path.join("."));
  throw new Error(`Invalid server configuration for ${keys.join(", ")}`);
}

export const env = Object.freeze(result.data);
