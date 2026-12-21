// Issue #1370 — CORS allowlist tests.
//
// Previously named cors.test.ts, which this repo's vitest config
// (include: ["**/*.unit.test.ts", ...]) never matched, and was missing
// the describe/expect/it/afterEach imports every other test file in this
// repo has (no `globals: true` in the vitest config) — so it never
// actually ran, and nothing caught the missing imports either.
import { afterEach, describe, expect, it } from "vitest";
import { isOriginAllowed, getAllowedOrigins, rejectDisallowedOrigin } from "./server/cors";

describe("CORS origin allowlist", () => {
  const ORIGINAL = process.env.ALLOWED_ORIGINS;
  afterEach(() => {
    if (ORIGINAL === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = ORIGINAL;
  });

  it("allows requests with no Origin header (non-browser clients)", () => {
    expect(isOriginAllowed(null)).toBe(true);
  });

  it("allows default production origins", () => {
    delete process.env.ALLOWED_ORIGINS;
    expect(isOriginAllowed("https://enclips.ai")).toBe(true);
    expect(isOriginAllowed("https://www.enclips.ai")).toBe(true);
  });

  it("rejects unknown origins", () => {
    delete process.env.ALLOWED_ORIGINS;
    expect(isOriginAllowed("https://evil.example.com")).toBe(false);
    expect(isOriginAllowed("http://localhost:3000")).toBe(false);
  });

  it("honours ALLOWED_ORIGINS env allowlist", () => {
    process.env.ALLOWED_ORIGINS = "https://staging.enclips.ai, https://preview.vercel.app";
    expect(getAllowedOrigins()).toEqual(["https://staging.enclips.ai", "https://preview.vercel.app"]);
    expect(isOriginAllowed("https://staging.enclips.ai")).toBe(true);
    expect(isOriginAllowed("https://enclips.ai")).toBe(false);
  });
});

// #1570 — the SSE proxy (app/api/sse/[...path]/route.ts) and the main
// proxy (app/api/proxy/[...path]/route.ts) both reach this exact function
// through buildForwardHeaders; pinning it here covers both call sites at
// once, since neither route re-implements the check itself.
describe("rejectDisallowedOrigin", () => {
  const ORIGINAL = process.env.ALLOWED_ORIGINS;
  afterEach(() => {
    if (ORIGINAL === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = ORIGINAL;
  });

  it("returns null (request proceeds) for an allowed origin", () => {
    delete process.env.ALLOWED_ORIGINS;
    const req = { headers: new Headers({ origin: "https://enclips.ai" }) };
    expect(rejectDisallowedOrigin(req)).toBeNull();
  });

  it("returns null (request proceeds) when no Origin header is present", () => {
    const req = { headers: new Headers() };
    expect(rejectDisallowedOrigin(req)).toBeNull();
  });

  it("returns a 403 for a cross-site Origin, e.g. a page opening an EventSource to this route", async () => {
    delete process.env.ALLOWED_ORIGINS;
    const req = { headers: new Headers({ origin: "https://evil.example.com" }) };
    const result = rejectDisallowedOrigin(req, "req_test");
    expect(result).not.toBeNull();
    expect(result!.status).toBe(403);
    const body = await result!.json();
    expect(body.code).toBe("ORIGIN_NOT_ALLOWED");
  });
});
