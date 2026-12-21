import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AnalyticsPageSkeleton,
  DashboardPageSkeleton,
  EarningsPageSkeleton,
  TransactionListSkeleton,
  WalletPageSkeleton,
} from "./SkeletonPresets";
import Skeleton, { CardSkeleton, RowSkeleton } from "./Skeleton";

// #1582 — the atomic Skeleton/CardSkeleton/RowSkeleton bars stay
// aria-hidden (correct: many render per page, so each one announcing
// "Loading" individually would be noisy). The group containers that wrap
// them announce loading state once instead — this pins that both halves
// of the pattern hold, and closes the one place that was missing it
// (TransactionListSkeleton, used standalone in app/wallet/page.tsx with no
// wrapper of its own before this fix).
describe("Skeleton loading announcements", () => {
  it("the atomic Skeleton/CardSkeleton/RowSkeleton stay hidden from assistive tech", () => {
    expect(renderToStaticMarkup(<Skeleton />)).toContain('aria-hidden="true"');
    expect(renderToStaticMarkup(<CardSkeleton />)).toContain('aria-hidden="true"');
    expect(renderToStaticMarkup(<RowSkeleton />)).toContain('aria-hidden="true"');
  });

  it("TransactionListSkeleton announces its own loading state (the standalone-usage gap)", () => {
    const html = renderToStaticMarkup(<TransactionListSkeleton />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Loading transactions"');
  });

  it.each([
    [DashboardPageSkeleton, "Loading dashboard"],
    [AnalyticsPageSkeleton, "Loading analytics"],
    [EarningsPageSkeleton, "Loading earnings"],
    [WalletPageSkeleton, "Loading wallet"],
  ] as const)("%p announces aria-busy and a descriptive label", (Component, label) => {
    const html = renderToStaticMarkup(<Component />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain(`aria-label="${label}"`);
  });
});
