import "server-only";
import { z } from "zod";

// Only these public messages may cross the HTTP boundary.
const problems = {
  VALIDATION_FAILED: [400, "Check the submitted fields."],
  SESSION_REQUIRED: [401, "Sign in to continue."],
  FORBIDDEN: [403, "You do not have permission to perform this action."],
  NOT_FOUND: [404, "The requested resource is unavailable."],
  REVISION_CONFLICT: [409, "This record has changed. Refresh and try again."],
  FILE_TOO_LARGE: [413, "The file is too large."],
  UNSUPPORTED_MEDIA: [415, "The content type is unsupported."],
  RATE_LIMITED: [429, "Too many requests. Try again later."],
  INTERNAL_ERROR: [500, "An unexpected error occurred."],
  DEPENDENCY_UNAVAILABLE: [503, "A required service is temporarily unavailable."],
} as const;

const fieldCodes = new Set([
  "INVALID_TYPE",
  "TOO_BIG",
  "TOO_SMALL",
  "INVALID_FORMAT",
  "NOT_MULTIPLE_OF",
  "UNRECOGNIZED_KEYS",
  "INVALID_UNION",
  "INVALID_KEY",
  "INVALID_ELEMENT",
  "INVALID_VALUE",
  "CUSTOM",
]);

type FieldIssue = { path: string | readonly PropertyKey[]; code: string; message?: string };
type Problem =
  | { code: "VALIDATION_FAILED"; schema?: z.ZodType; fields?: FieldIssue[] }
  | { code: "REVISION_CONFLICT"; currentRevision?: number }
  | { code: "RATE_LIMITED"; retryAfterSeconds: number }
  | {
      code: Exclude<
        keyof typeof problems,
        "VALIDATION_FAILED" | "REVISION_CONFLICT" | "RATE_LIMITED"
      >;
    };

// A record key or custom issue path can be a submitted value, even if it looks like a field name.
function publicPath(schema: z.ZodType | undefined, path: FieldIssue["path"]) {
  const parts = typeof path === "string" ? [path] : path;
  let current: unknown = schema;
  for (const part of parts) {
    while (current instanceof z.ZodOptional || current instanceof z.ZodNullable) {
      current = current.unwrap();
    }
    if (
      current instanceof z.ZodObject &&
      typeof part === "string" &&
      Object.hasOwn(current.shape, part)
    ) {
      current = current.shape[part];
    } else if (
      current instanceof z.ZodArray &&
      typeof part === "number" &&
      Number.isSafeInteger(part) &&
      part >= 0
    ) {
      current = current.element;
    } else {
      return "input";
    }
  }
  return parts.join(".") || "input";
}

export class ApiError extends Error {
  readonly problem: Problem;

  constructor(problem: Problem) {
    super(problem.code);
    if (
      problem.code === "REVISION_CONFLICT" &&
      problem.currentRevision !== undefined &&
      (!Number.isSafeInteger(problem.currentRevision) || problem.currentRevision < 0)
    ) {
      throw new RangeError("Current revision must be a nonnegative safe integer.");
    }
    if (
      problem.code === "RATE_LIMITED" &&
      (!Number.isSafeInteger(problem.retryAfterSeconds) || problem.retryAfterSeconds < 1)
    ) {
      throw new RangeError("Retry-After must be a positive whole number of seconds.");
    }
    this.problem = Object.freeze({ ...problem });
  }
}

export function mapApiError(cause: unknown) {
  const problem: Problem = cause instanceof ApiError ? cause.problem : { code: "INTERNAL_ERROR" };
  const [status, message] = problems[problem.code];
  // Rebuild each public field. Never forward caller messages or additional properties.
  const fields =
    problem.code === "VALIDATION_FAILED"
      ? problem.fields?.map(({ path, code }) => ({
          path: publicPath(problem.schema, path),
          code: fieldCodes.has(code) ? code : "INVALID_VALUE",
          message: "Check this value.",
        }))
      : undefined;
  return {
    status,
    error: {
      code: problem.code,
      message,
      fields,
      currentRevision: problem.code === "REVISION_CONFLICT" ? problem.currentRevision : undefined,
    },
    retryAfterSeconds: problem.code === "RATE_LIMITED" ? problem.retryAfterSeconds : undefined,
  };
}
