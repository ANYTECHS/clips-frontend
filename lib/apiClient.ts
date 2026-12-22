
import { reportError } from './errorReporting';
import { REQUEST_ID_HEADER } from './requestHeaders';


const getApiBaseUrl = () => {
  if (typeof window === 'undefined') {

    return process.env.API_URL || 'https://clipcash-api.onrender.com';
  }

  return '/api/proxy';
};

const API_BASE_URL = getApiBaseUrl();

const UNSAFE_METHODS = ['post', 'put', 'patch', 'delete'];

function readCookie(name: string): string | null {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

/** The handful of axios request-config options this app actually uses. */
export interface ApiRequestConfig {
  headers?: Record<string, string>;
  /** Serialized onto the URL as a query string, axios-`params`-style. */
  params?: Record<string, string | number | boolean | null | undefined>;
  /** Internal: set by the 401-retry wrapper so a request is only retried once. */
  _retry?: boolean;
  /** Internal: axios config carried an escape hatch from the refresh-retry check; kept for parity. */
  _sessionCheck?: boolean;
}

/**
 * `T` is the response body type. Callers should pass it explicitly
 * (`apiClient.get<Clip[]>(...)`); the `any` default exists only so the
 * existing untyped call sites keep compiling, matching axios's own default.
 */
export interface ApiResponse<T = any> {
  data: T;
  status: number;
  headers: Record<string, string>;
  config: ApiRequestConfig & { url: string; method: string };
}

/** Thrown in place of axios's AxiosError; same shape the rest of the app already reads (`err.response.status` etc.). */
export class ApiClientError extends Error {
  response?: { data: unknown; status: number; headers: Record<string, string> };
  config?: ApiRequestConfig & { url: string; method: string };
  code?: string;

  constructor(message: string) {
    super(message);
    this.name = 'ApiClientError';
  }
}

function buildUrl(url: string, params?: ApiRequestConfig['params']): string {
  if (!params) return url;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) query.set(key, String(value));
  }
  const qs = query.toString();
  if (!qs) return url;
  return url + (url.includes('?') ? '&' : '?') + qs;
}

function headersToObject(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

async function parseResponseBody(res: Response): Promise<unknown> {
  if (res.status === 204 || res.status === 205) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  // Matches axios's default transformResponse: try JSON regardless of the
  // Content-Type header, falling back to the raw text if it doesn't parse.
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/** Pulls the backend's `message` (a string, or NestJS's array of validation messages) out of an error body. */
function getBackendMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object' || !('message' in data)) return undefined;
  const message: unknown = data.message;
  const first: unknown = Array.isArray(message) ? (message as unknown[])[0] : message;
  return first ? String(first) : undefined;
}

async function performRequest<T>(
  method: string,
  url: string,
  data: unknown,
  config: ApiRequestConfig
): Promise<ApiResponse<T>> {
  const lowerMethod = method.toLowerCase();
  const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;

  // Never set Content-Type ourselves for FormData — the browser must add its
  // own, with the multipart boundary, the same way axios's browser adapter
  // strips any caller-provided Content-Type for FormData bodies.
  const headers: Record<string, string> = { ...config.headers };
  if (isFormData) {
    delete headers['Content-Type'];
  } else if (!headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const fullUrl = API_BASE_URL + buildUrl(url, config.params);
  const body: BodyInit | undefined = isFormData
    ? (data as FormData)
    : data !== undefined
      ? JSON.stringify(data)
      : undefined;

  if (typeof window !== 'undefined') {
    if (UNSAFE_METHODS.includes(lowerMethod) && !headers['Idempotency-Key']) {
      headers['Idempotency-Key'] = crypto.randomUUID();
    }
    // Double-submit CSRF: echo the `_csrf` cookie issued by the backend.
    if (UNSAFE_METHODS.includes(lowerMethod)) {
      const csrfToken = readCookie('_csrf');
      if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
    }
  }

  const requestConfig = { ...config, url, method: lowerMethod };

  let res: Response;
  try {
    res = await fetch(fullUrl, {
      method: method.toUpperCase(),
      headers,
      body,
      credentials: typeof window !== 'undefined' ? 'include' : 'same-origin',
    });
  } catch (networkErr: unknown) {
    const networkMessage = networkErr instanceof Error ? networkErr.message : undefined;
    const err = new ApiClientError(networkMessage || 'Network Error');
    err.code = 'ERR_NETWORK';
    err.config = requestConfig;
    throw err;
  }

  const responseData = await parseResponseBody(res);
  const responseHeaders = headersToObject(res.headers);

  if (!res.ok) {
    const message =
      getBackendMessage(responseData) ||
      res.statusText ||
      `Request failed with status code ${res.status}`;
    const err = new ApiClientError(message);
    err.response = { data: responseData, status: res.status, headers: responseHeaders };
    err.config = requestConfig;
    throw err;
  }

  return { data: responseData as T, status: res.status, headers: responseHeaders, config: requestConfig };
}

/**
 * Wraps performRequest with the same two behaviours axios's response
 * interceptor used to provide: tagging 5xx errors with the backend's request
 * ID for Sentry correlation, and a one-shot refresh-and-retry on a 401 (for
 * anything other than the refresh call itself, wallet auth, or an explicit
 * session-existence check).
 */
async function requestWithAuthHandling<T>(
  method: string,
  url: string,
  data: unknown,
  config: ApiRequestConfig
): Promise<ApiResponse<T>> {
  try {
    return await performRequest<T>(method, url, data, config);
  } catch (error: unknown) {
    if (typeof window === 'undefined') throw error;

    const response = error instanceof ApiClientError ? error.response : undefined;
    const status = response?.status;
    const requestId: string | undefined = response?.headers[REQUEST_ID_HEADER];
    if (requestId && status !== undefined && status >= 500) {
      reportError(error, { requestId });
    }

    if (status !== 401 || config._retry) throw error;

    const isWalletAuth = url.includes('/auths/wallet/');
    const isSessionCheck = url.includes('/users/me') && config._sessionCheck;
    const isAuthEndpoint = url.includes('/auths/') || url.includes('/auth/');
    if (url === '/auths/refresh' || isWalletAuth || isSessionCheck || isAuthEndpoint) {
      throw error;
    }

    try {
      await requestWithAuthHandling('post', '/auths/refresh', undefined, {});
      return await requestWithAuthHandling<T>(method, url, data, { ...config, _retry: true });
    } catch (refreshError) {
      const PUBLIC_PATHS = ['/', '/login', '/signup', '/clips', '/docs'];
      const currentPath = window.location.pathname;
      const isPublic = PUBLIC_PATHS.some((p) => currentPath === p || currentPath.startsWith(p + '/'));
      if (!isPublic) {
        window.location.href = '/login';
      }
      throw refreshError;
    }
  }
}

function makeMethod(method: string) {
  if (method === 'get' || method === 'delete') {
    return <T = any>(url: string, config: ApiRequestConfig = {}) =>
      requestWithAuthHandling<T>(method, url, undefined, config);
  }
  return <T = any>(url: string, data?: unknown, config: ApiRequestConfig = {}) =>
    requestWithAuthHandling<T>(method, url, data, config);
}

const apiClient = {
  get: makeMethod('get'),
  post: makeMethod('post'),
  put: makeMethod('put'),
  patch: makeMethod('patch'),
  delete: makeMethod('delete'),
};

export default apiClient;
