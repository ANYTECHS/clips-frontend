import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Breadcrumbs from "./Breadcrumbs";

// usePathname() is called unconditionally even though these tests always
// pass `items` (bypassing its result) — mocked so the hook call itself
// never needs a real Next.js router context.
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/projects/clip-123",
}));

// #1583 — already correctly implemented (via the `items` prop, which
// bypasses usePathname() entirely); pins the behavior with a regression
// test instead of a production change.
describe("Breadcrumbs landmark and aria-current", () => {
  const items = [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Projects", href: "/dashboard/projects" },
    { label: "Clip 123" },
  ];

  it("wraps the list in a nav landmark labeled Breadcrumb", () => {
    const html = renderToStaticMarkup(<Breadcrumbs items={items} />);
    expect(html).toMatch(/<nav aria-label="Breadcrumb"/);
  });

  it("marks only the last (current page) item with aria-current=page", () => {
    const html = renderToStaticMarkup(<Breadcrumbs items={items} />);
    expect(html).toContain('aria-current="page"');
    // Exactly one occurrence — not on the earlier links.
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
  });

  it("does not render aria-current on non-current links", () => {
    const html = renderToStaticMarkup(<Breadcrumbs items={items} />);
    expect(html).toContain('href="/dashboard"');
    expect(html).toContain('href="/dashboard/projects"');
    // Neither link carries aria-current at all (only the final <span> does).
    const beforeFinalSpan = html.split("Clip 123")[0];
    expect(beforeFinalSpan).not.toContain("aria-current");
  });
});
