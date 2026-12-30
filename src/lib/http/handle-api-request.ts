import "server-only";
import { randomUUID } from "node:crypto";
import { logRequest, type Operation } from "../logging/logger";
import { mapApiError } from "./api-error";

type ApiResult =
  | { status?: 200 | 201 | 202; data: object | string | number | boolean | null }
  | { status: 204; data?: never };

export async function handleApiRequest(
  operation: Operation,
  handler: (requestId: string) => Promise<ApiResult> | ApiResult,
): Promise<Response> {
  const requestId = randomUUID();
  const start = performance.now();
  const headers = new Headers({
    "X-Request-Id": requestId,
    "Cache-Control": "private, no-store",
  });

  let response: Response;
  let errorCode: string | undefined;
  try {
    const result = await handler(requestId);
    response =
      result.status === 204
        ? new Response(null, { status: 204, headers })
        : Response.json({ data: result.data, requestId }, { status: result.status, headers });
  } catch (cause) {
    const { status, error, retryAfterSeconds } = mapApiError(cause);
    errorCode = error.code;
    if (retryAfterSeconds !== undefined) headers.set("Retry-After", String(retryAfterSeconds));
    response = Response.json({ error, requestId }, { status, headers });
  }

  logRequest({
    ...operation,
    requestId,
    status: response.status,
    durationMs: performance.now() - start,
    errorCode,
  });
  return response;
}
