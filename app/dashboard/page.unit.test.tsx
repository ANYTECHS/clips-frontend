import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DashboardErrorBoundary } from "./page";

// #1601 — useSuspenseQuery (unlike the old useQuery + isLoading check)
// throws a failed fetch to the nearest Error Boundary instead of just
// leaving `data` undefined. The Suspense fallback and the resolved-data
// path can't be exercised here: renderToStaticMarkup doesn't support
// Suspense's async rendering at all (this repo's vitest config uses
// environment: "node", no streaming SSR). A synchronous throw during
// render, which an Error Boundary catches the same way server-side as
// client-side, is testable — so this pins that DashboardErrorBoundary
// still falls back to an empty-state DashboardContent instead of
// crashing the page, preserving the previous silent-fallback behavior.
vi.mock("@/components/dashboard/DashboardContent", () => ({
  default: ({ stats, projects }: { stats: { clips: string }; projects: unknown[] }) => (
    <div data-testid="dashboard-content" data-clips={stats.clips} data-project-count={projects.length} />
  ),
}));

function Thrower(): React.ReactElement {
  throw new Error("simulated dashboard data fetch failure");
}

describe("DashboardErrorBoundary", () => {
  it("falls back to an empty-state DashboardContent instead of crashing", () => {
    // React logs the caught error to console.error by default; silence it
    // for this expected-to-throw test.
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const html = renderToStaticMarkup(
        <DashboardErrorBoundary>
          <Thrower />
        </DashboardErrorBoundary>,
      );
      expect(html).toContain('data-testid="dashboard-content"');
      expect(html).toContain('data-clips="0"');
      expect(html).toContain('data-project-count="0"');
    } finally {
      consoleError.mockRestore();
    }
  });
});
