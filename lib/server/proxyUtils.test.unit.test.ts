import { describe, expect, it } from "vitest";
import { forwardRequestId } from "./proxyUtils";

describe("forwardRequestId", () => {
  it("removes hop-by-hop headers and injects the request ID", () => {
    const headers = new Headers({
      host: "app.example",
      "accept-encoding": "gzip",
      "content-length": "123",
      authorization: "Bearer token",
    });

    const forwarded = forwardRequestId(headers, "req_test-123");

    expect(forwarded.get("host")).toBeNull();
    expect(forwarded.get("accept-encoding")).toBeNull();
    expect(forwarded.get("content-length")).toBeNull();
    expect(forwarded.get("authorization")).toBe("Bearer token");
    expect(forwarded.get("x-request-id")).toBe("req_test-123");
  });

  it("does not mutate the original headers", () => {
    const original = new Headers({ host: "app.example", "x-request-id": "old" });
    const forwarded = forwardRequestId(original, "new");

    expect(original.get("host")).toBe("app.example");
    expect(original.get("x-request-id")).toBe("old");
    expect(forwarded.get("x-request-id")).toBe("new");
  });
});
