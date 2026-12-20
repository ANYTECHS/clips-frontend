export interface ApiErrorBody {
  error: string;
  message: string;
  code?: string;
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.error !== "string" || v.error.length === 0) return false;
  if (typeof v.message !== "string" || v.message.length === 0) return false;
  if ("code" in v && v.code !== undefined && typeof v.code !== "string") return false;
  return true;
}

export function getApiErrorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const v = body as Record<string, unknown>;
    if (typeof v.message === "string" && v.message) return v.message;
    if (typeof v.error === "string" && v.error) return v.error;
  }
  return fallback;
}
