import "server-only";

import { cookies } from "next/headers";
import { rejectDisallowedOrigin } from "@/lib/server/cors";
import { REQUEST_ID_HEADER } from "@/lib/requestHeaders";
import { resolveRequestId } from "@/lib/server/requestId";

export interface ForwardedProxyRequest {
  requestId: string;
  originBlock: Response | null;
  headers: Headers;
  cookieHeader: string;
}

export function forwardRequestId(headers: Headers, requestId: string): Headers {
  const forwarded = new Headers(headers);
  forwarded.delete("host");
  forwarded.delete("accept-encoding");
  forwarded.delete("content-length");
  forwarded.set(REQUEST_ID_HEADER, requestId);
  return forwarded;
}

export async function buildForwardHeaders(
  req: { headers: Headers },
  extraHeaders?: Record<string, string>,
): Promise<ForwardedProxyRequest> {
  const requestId = resolveRequestId(req.headers);
  const originBlock = rejectDisallowedOrigin(req, requestId);
  const headers = forwardRequestId(req.headers, requestId);

  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  const cookieHeader = allCookies.map((cookie) =>
    `${cookie.name}=${cookie.value}`,
  ).join("; ");
  if (cookieHeader) headers.set("cookie", cookieHeader);

  Object.entries(extraHeaders ?? {}).forEach(([key, value]) => {
    headers.set(key, value);
  });

  return { requestId, originBlock, headers, cookieHeader };
}
