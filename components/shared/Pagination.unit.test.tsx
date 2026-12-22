import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Pagination from "./Pagination";

// #1579 — pinning test: the component already wraps its controls in
// <nav aria-label="Pagination">, gives Previous/Next descriptive aria-labels,
// and marks the current page with aria-current="page". Nothing to fix here.
describe("Pagination accessibility", () => {
  it("wraps the controls in a nav landmark labeled Pagination", () => {
    const html = renderToStaticMarkup(
      <Pagination page={2} onPageChange={() => {}} hasNextPage />
    );

    expect(html).toContain("<nav");
    expect(html).toContain('aria-label="Pagination"');
  });

  it("gives the previous/next buttons descriptive aria-labels", () => {
    const html = renderToStaticMarkup(
      <Pagination page={2} onPageChange={() => {}} hasNextPage />
    );

    expect(html).toContain('aria-label="Previous page"');
    expect(html).toContain('aria-label="Next page"');
  });

  it("marks the current page indicator with aria-current=page", () => {
    const html = renderToStaticMarkup(
      <Pagination page={3} onPageChange={() => {}} hasNextPage={false} />
    );

    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Page 3");
  });

  it("renders nothing on page 1 with no next page", () => {
    const html = renderToStaticMarkup(
      <Pagination page={1} onPageChange={() => {}} hasNextPage={false} />
    );

    expect(html).toBe("");
  });
});
