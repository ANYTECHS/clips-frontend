import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useQueryClient } from "@tanstack/react-query";
import QueryProvider from "./QueryProvider";

// #1600 — QueryProvider already sets a non-zero global staleTime (not the
// React Query default of 0), and every individual useQuery call across
// this codebase already sets its own staleTime appropriate to how fresh
// it needs to be (several explicitly use 0 for must-be-fresh cases, e.g.
// app/projects/page.tsx's `staleTime: hasCachedData ? 30_000 : 0`). Pins
// the provider-level default instead of changing it, since there was
// nothing to fix.
describe("QueryProvider default staleTime", () => {
  it("sets a non-zero global default so mounts don't all refetch immediately", () => {
    let capturedStaleTime: number | undefined;
    function Probe() {
      const client = useQueryClient();
      capturedStaleTime = client.getDefaultOptions().queries?.staleTime as number | undefined;
      return null;
    }

    renderToStaticMarkup(
      <QueryProvider>
        <Probe />
      </QueryProvider>,
    );

    expect(capturedStaleTime).toBeGreaterThan(0);
  });
});
