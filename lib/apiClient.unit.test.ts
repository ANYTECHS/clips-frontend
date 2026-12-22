import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import apiClient, { ApiClientError } from "./apiClient";

/**
 * #1598 — apiClient.ts replaced axios with a thin fetch wrapper. These tests
 * cover the axios-compatible contract every call site in this app already
 * relies on: `{ data, status }` on success, `err.response.{status,data}` on
 * failure, the `params` config serialized onto the URL, and FormData bodies
 * never getting a caller- or wrapper-set Content-Type (the browser must add
 * its own, with the multipart boundary).
 *
 * `window` is undefined in this repo's vitest "node" environment, so the
 * CSRF/Idempotency-Key/401-retry behaviour (all gated on `typeof window !==
 * "undefined"`) is exercised by stubbing a minimal `window`/`document` for
 * just those tests, restored afterwards.
 */

function mockFetchOnce(responseInit: { status: number; json?: unknown; text?: string; headers?: Record<string, string> }) {
  const headers = new Headers(responseInit.headers);
  if (responseInit.json !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const body = responseInit.json !== undefined ? JSON.stringify(responseInit.json) : (responseInit.text ?? "");
  return vi.fn().mockResolvedValue(new Response(body, { status: responseInit.status, headers }));
}

describe("apiClient (fetch-based)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("a successful GET returns { data, status } like axios did", async () => {
    const fetchMock = mockFetchOnce({ status: 200, json: { id: 1, name: "Ada" } });
    vi.stubGlobal("fetch", fetchMock);

    const res = await apiClient.get<{ id: number; name: string }>("/users/me");

    expect(res.status).toBe(200);
    expect(res.data).toEqual({ id: 1, name: "Ada" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/users/me");
    expect(init.method).toBe("GET");
  });

  it("serializes the `params` config onto the URL, axios-params-style", async () => {
    const fetchMock = mockFetchOnce({ status: 200, json: [] });
    vi.stubGlobal("fetch", fetchMock);

    await apiClient.get("/clips/1/download", { params: { token: "abc", page: 2 } });

    const [url] = fetchMock.mock.calls[0];
    const parsed = new URL(String(url), "http://example.test");
    expect(parsed.pathname).toContain("/clips/1/download");
    expect(parsed.searchParams.get("token")).toBe("abc");
    expect(parsed.searchParams.get("page")).toBe("2");
  });

  it("a non-2xx response throws an ApiClientError with response.status/data, like an AxiosError", async () => {
    vi.stubGlobal("fetch", mockFetchOnce({ status: 404, json: { message: "Not found" } }));

    await expect(apiClient.get("/clips/999")).rejects.toMatchObject({
      response: { status: 404, data: { message: "Not found" } },
    });
  });

  it("the thrown error is an instance of ApiClientError", async () => {
    vi.stubGlobal("fetch", mockFetchOnce({ status: 404, json: { message: "Not found" } }));

    await expect(apiClient.get("/clips/999")).rejects.toBeInstanceOf(ApiClientError);
  });

  it("JSON-serializes a plain object body and sets Content-Type", async () => {
    const fetchMock = mockFetchOnce({ status: 200, json: { ok: true } });
    vi.stubGlobal("fetch", fetchMock);

    await apiClient.post("/auths/signin", { email: "a@b.com", password: "secret123" });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.body).toBe(JSON.stringify({ email: "a@b.com", password: "secret123" }));
    expect(init.headers["Content-Type"]).toBe("application/json");
  });

  it("a FormData body is sent as-is, with no Content-Type set by the wrapper", async () => {
    const fetchMock = mockFetchOnce({ status: 200, json: { ok: true } });
    vi.stubGlobal("fetch", fetchMock);

    const form = new FormData();
    form.append("file", new Blob(["x"]), "avatar.png");
    await apiClient.post("/users/me/avatar", form, { headers: { "Content-Type": "multipart/form-data" } });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.body).toBe(form);
    expect(init.headers["Content-Type"]).toBeUndefined();
  });

  describe("browser-only behaviour (CSRF, Idempotency-Key, 401 retry)", () => {
    beforeEach(() => {
      vi.stubGlobal("window", { location: { pathname: "/dashboard", href: "" } });
      vi.stubGlobal("document", { cookie: "_csrf=tok-123" });
    });

    it("adds Idempotency-Key and echoes the _csrf cookie as X-CSRF-Token for unsafe methods", async () => {
      const fetchMock = mockFetchOnce({ status: 200, json: { ok: true } });
      vi.stubGlobal("fetch", fetchMock);

      await apiClient.post("/clips", { title: "x" });

      const [, init] = fetchMock.mock.calls[0];
      expect(init.headers["X-CSRF-Token"]).toBe("tok-123");
      expect(typeof init.headers["Idempotency-Key"]).toBe("string");
      expect(init.headers["Idempotency-Key"].length).toBeGreaterThan(0);
    });

    it("never adds CSRF/Idempotency-Key headers for a GET", async () => {
      const fetchMock = mockFetchOnce({ status: 200, json: {} });
      vi.stubGlobal("fetch", fetchMock);

      await apiClient.get("/videos?page=1");

      const [, init] = fetchMock.mock.calls[0];
      expect(init.headers["X-CSRF-Token"]).toBeUndefined();
      expect(init.headers["Idempotency-Key"]).toBeUndefined();
    });

    it("on a 401, refreshes once and retries the original request", async () => {
      const refreshResponse = new Response("", { status: 200 });
      const unauthorized = new Response(JSON.stringify({ message: "Unauthorized" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });
      const retrySuccess = new Response(JSON.stringify({ id: 1 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(unauthorized) // original /videos/1 request
        .mockResolvedValueOnce(refreshResponse) // /auths/refresh
        .mockResolvedValueOnce(retrySuccess); // retried /videos/1
      vi.stubGlobal("fetch", fetchMock);

      const res = await apiClient.get("/videos/1");

      expect(res.data).toEqual({ id: 1 });
      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(String(fetchMock.mock.calls[1][0])).toContain("/auths/refresh");
    });

    it("a 401 from a wallet-auth endpoint is never retried", async () => {
      const fetchMock = mockFetchOnce({ status: 401, json: { message: "Bad signature" } });
      vi.stubGlobal("fetch", fetchMock);

      await expect(apiClient.post("/auths/wallet/signin", { address: "G..." })).rejects.toMatchObject({
        response: { status: 401 },
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
