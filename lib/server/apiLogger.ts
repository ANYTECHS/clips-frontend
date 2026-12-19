import "server-only";


const REDACTED = "<redacted>";

function bodyLogPaths(): string[] {
  return (process.env.API_LOG_BODY_PATHS || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

export function shouldLogBody(path: string): boolean {
  return bodyLogPaths().some(
    (p) => p && (path === p || path.startsWith(`${p}/`))
  );
}

export function logApiRequest(args: {
  method: string;
  path: string;
  status: number;
  durationMs: number;
  body?: string | null;
  logBody?: boolean;
}): void {
  const { method, path, status, durationMs, body } = args;
  const hasBody =
    args.logBody === true && typeof body === "string" && body.length > 0;
  const bodyPreview = hasBody ? body!.slice(0, 500) : REDACTED;
  console.log(
    `[api] ${method} ${path} status=${status} durationMs=${durationMs} ` +
      `authorization=${REDACTED} cookies=${REDACTED} body=${bodyPreview}`
  );
}
