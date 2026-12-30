import "server-only";
import type { z } from "zod";
import { ApiError } from "./api-error";

// Only errors from parsing external input should become client-facing 400s.
export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  throw new ApiError({
    code: "VALIDATION_FAILED",
    schema,
    fields: result.error.issues.map((issue) => ({
      path: issue.path,
      code: issue.code.toUpperCase(),
    })),
  });
}

export async function readJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const mimeType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (mimeType !== "application/json") {
    throw new ApiError({ code: "UNSUPPORTED_MEDIA" });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch (cause) {
    if (cause instanceof SyntaxError) throw new ApiError({ code: "VALIDATION_FAILED" });
    throw cause;
  }
  return parseInput(schema, input);
}
