import "server-only";

export type Operation = {
  module: string;
  operation: string;
};

type RequestLog = Operation & {
  requestId: string;
  status: number;
  durationMs: number;
  errorCode?: string;
};

// Use static identifiers, never request URLs, headers, payloads or exception text.
function label(value: string) {
  return /^[a-zA-Z][a-zA-Z0-9_.-]{0,63}$/.test(value) ? value : "unknown";
}

export function logRequest(entry: RequestLog) {
  const severity = entry.status >= 500 ? "error" : entry.status >= 400 ? "warn" : "info";
  console[severity](
    JSON.stringify({
      timestamp: new Date().toISOString(),
      severity,
      requestId: entry.requestId,
      module: label(entry.module),
      operation: label(entry.operation),
      status: entry.status,
      durationMs: Math.round(entry.durationMs),
      errorCode: entry.errorCode,
    }),
  );
}
