import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { logApiRequest, shouldLogBody } from '@/lib/apiLogger';
import { apiError } from '@/lib/apiResponse';
import { REQUEST_ID_HEADER } from '@/lib/requestId';
import { buildForwardHeaders } from '@/lib/server/proxyUtils';
import {
  InvalidCursorError,
  invalidCursorBody,
  isPaginatedListPath,
  normalizeListSearchParams,
} from '@/app/api/pagination';

// Disable Next.js body parsing — we stream the raw body directly to the backend.
// Without this, Next.js buffers and size-limits request bodies (bad for uploads/SSE).
export const dynamic = 'force-dynamic';

// Issue #1394 / #1603 — ETag support: forward the backend's ETag when it
// provides one. Only if the backend omits it AND the response is below the
// configurable size threshold do we compute one ourselves, so large bodies
// are never buffered twice. Honour If-None-Match with 304 Not Modified.
const ETAG_MAX_BYTES = Number(process.env.ETAG_MAX_BYTES) || 64 * 1024;

async function computeEtag(
  req: NextRequest,
  backendRes: Response,
  responseHeaders: Headers,
  targetUrl: string
): Promise<string | undefined> {
  const method = req.method;
  if (method !== 'GET' && method !== 'HEAD') return undefined;
  if (backendRes.status !== 200) return undefined;
  const contentType = responseHeaders.get('content-type') || '';
  // SSE streams and binary payloads are not cacheable here.
  if (contentType.includes('text/event-stream')) return undefined;
  if (!contentType.includes('json') && !contentType.includes('text/')) return undefined;

  // Prefer the backend's ETag and forward it as-is.
  const backendEtag = responseHeaders.get('etag');
  if (backendEtag) return backendEtag;

  // Skip ETag computation for large (or unknown-size) responses.
  const contentLength = backendRes.headers.get('content-length');
  const size = contentLength === null ? NaN : Number(contentLength);
  if (!Number.isFinite(size) || size < 0 || size > ETAG_MAX_BYTES) return undefined;

  const body = await backendRes.clone().text();
  const hash = createHash('sha256').update(`${targetUrl}:${body}`).digest('hex').slice(0, 32);
  const etag = `"${hash}"`;
  responseHeaders.set('etag', etag);
  return etag;
}

async function handler(req: NextRequest) {
  // Issue #1391 — correlate this request end-to-end (middleware → proxy →
  // backend → response) with a single request ID.
  const forwarded = await buildForwardHeaders(req);
  const { requestId, originBlock, headers, cookieHeader } = forwarded;
  if (originBlock) return originBlock;

  const startedAt = Date.now();
  const baseUrl = (process.env.API_URL || 'https://clipcash-api.onrender.com').replace(/\/+$/, '');

  const path = req.nextUrl.pathname.replace(/^\/api\/proxy/, '');
  let search = req.nextUrl.search;

  // Issue #1248 — list endpoints share one pagination contract: validate the
  // opaque cursor (400 on garbage) and apply the default / max `limit`.
  if (req.method === 'GET' && isPaginatedListPath(path)) {
    try {
      const normalized = normalizeListSearchParams(req.nextUrl.searchParams).toString();
      search = normalized ? `?${normalized}` : '';
    } catch (err) {
      if (err instanceof InvalidCursorError) {
        return apiError(400, invalidCursorBody(err).message ?? "Invalid cursor.", {
          code: "INVALID_CURSOR",
          requestId,
        });
      }
      throw err;
    }
  }

  const targetUrl = `${baseUrl}${path}${search}`;
  let bodyText: string | null = null;


  // Debug: log if cookies are present for auth-related paths
  if (path.includes('/auths/') || path.includes('/events/') || path.includes('/platforms/')) {
    const hasCookies = !!cookieHeader;
    console.log(`[proxy] ${req.method} ${path} - forwarded cookies: ${hasCookies}`);
  }

  let backendRes: Response;
  try {
    // For simple JSON requests, we can read the body to avoid streaming issues
    // For large uploads and SSE, we keep the stream
    const contentType = req.headers.get('content-type') || '';
    let body: any = req.body;

    if (contentType.includes('application/json') && !['GET', 'HEAD'].includes(req.method)) {
      const text = await req.text();
      body = text;
      bodyText = text;
    }

    // Give the backend up to 45s to respond on non-GET requests. Render's
    // free tier can take 30+s to cold-start (the default undici connect
    // timeout is 10s which is too short for POSTs like /auth/stellar/connect).
    // GET requests (including SSE streams) keep the default timeout.
    const fetchTimeout = ['GET', 'HEAD'].includes(req.method)
      ? undefined
      : AbortSignal.timeout(45_000);

    backendRes = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
      // We manually forward cookies via the 'cookie' header in 'headers'
      // so we don't need fetch to try and manage credentials itself.
      duplex: 'half',
      ...(fetchTimeout ? { signal: fetchTimeout } : {}),
    } as RequestInit);
  } catch (err: any) {
    // ECONNRESET / ECONNREFUSED / ENOTFOUND = Render backend is waking up from sleep
    // (free tier spins down after 15 min of inactivity, takes ~30s to wake up;
    //  ENOTFOUND happens during cold-start before DNS propagates back to the node)
    // UND_ERR_CONNECT_TIMEOUT = undici connection timeout during wake-up
    // TimeoutError = AbortSignal.timeout() fired (45s) — backend still cold-starting
    const code = err?.cause?.code ?? err?.code ?? '';
    const msg  = err?.message ?? '';
    const name = err?.name ?? '';
    const isWakeUp =
      code === 'ECONNRESET'           ||
      code === 'ECONNREFUSED'         ||
      code === 'ETIMEDOUT'            ||
      code === 'ENOTFOUND'            ||
      code === 'UND_ERR_CONNECT_TIMEOUT' ||
      name === 'TimeoutError'         ||
      msg.includes('UND_ERR_CONNECT_TIMEOUT') ||
      msg.includes('aborted');

    console.error(
      `[proxy] ${req.method} ${path} → ${isWakeUp ? 'backend waking up' : 'connection error'}: ${code || msg}`
    );
    logApiRequest({
      method: req.method,
      path: req.nextUrl.pathname,
      status: 503,
      durationMs: Date.now() - startedAt,
    });

    return apiError(
      503,
      isWakeUp
        ? 'Server is starting up — please wait a moment and try again.'
        : 'Could not reach the server.',
      { code: isWakeUp ? 'BACKEND_STARTING' : 'BACKEND_UNREACHABLE', requestId, cause: err }
    );
  }

  logApiRequest({
    method: req.method,
    path: req.nextUrl.pathname,
    status: backendRes.status,
    durationMs: Date.now() - startedAt,
    body: bodyText,
    logBody: shouldLogBody(req.nextUrl.pathname),
  });

  const responseHeaders = new Headers(backendRes.headers);
  // Remove encoding headers — no longer valid after Node's auto-decompression
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.set(REQUEST_ID_HEADER, requestId);

  // Fix Set-Cookie headers forwarded from the backend
  const setCookies = responseHeaders.getSetCookie();
  if (setCookies.length > 0) {
    responseHeaders.delete('set-cookie');
    setCookies.forEach(cookie => {
      // Normalise Path to / so the cookie is available to the entire app,
      // not just requests under /api/proxy/
      let newCookie = cookie.replace(/Path=\/[^;]*/g, 'Path=/');
      if (!newCookie.match(/Path=/i)) {
        newCookie += '; Path=/';
      }

      // Strip Domain so the cookie binds to the current host (important on localhost)
      newCookie = newCookie.replace(/;\s*Domain=[^;]+/gi, '');

      // Ensure SameSite=Lax if not already set
      if (!newCookie.match(/SameSite=/i)) {
        newCookie += '; SameSite=Lax';
      }

      if (process.env.NODE_ENV === 'production' && !newCookie.match(/Secure/i)) {
        newCookie += '; Secure';
      }

      responseHeaders.append('set-cookie', newCookie);
    });
  }

  // Log 4xx and 5xx errors for debugging
  if (backendRes.status >= 400) {
    backendRes.clone().text().then(body => {
      console.error(`[proxy] ${req.method} ${path} → ${backendRes.status}`);
      if (typeof body === 'string') {
        console.error('[proxy] backend error response:', body.slice(0, 500));
      }
    }).catch(() => {});
  }

  // SSE streams: configure headers for real-time delivery
  const isSSE = responseHeaders.get('content-type')?.includes('text/event-stream');
  if (isSSE) {
    console.log('[proxy] SSE stream detected — configuring for real-time delivery');
    responseHeaders.set('cache-control', 'no-cache');
    responseHeaders.set('x-accel-buffering', 'no');
    responseHeaders.set('connection', 'keep-alive');
  }

  const etag = await computeEtag(req, backendRes, responseHeaders, targetUrl);
  const ifNoneMatch = etag ? req.headers.get('if-none-match') : null;
  const etagMatches = !!etag && !!ifNoneMatch && ifNoneMatch
    .split(',')
    .map((v) => v.trim())
    .some((v) => v === etag || v === `W/${etag}`);

  if (etag && etagMatches) {
    // Issue #1394 — 304 Not Modified: the client already holds this representation.
    return new NextResponse(null, {
      status: 304,
      headers: {
        etag,
        'cache-control': responseHeaders.get('cache-control') || 'no-cache',
        [REQUEST_ID_HEADER]: requestId,
      },
    });
  }

  return new NextResponse(backendRes.body, {
    status: backendRes.status,
    headers: responseHeaders,
  });
}

export const GET     = handler;
export const POST    = handler;
export const PUT     = handler;
export const PATCH   = handler;
export const DELETE  = handler;
export const OPTIONS = handler;
