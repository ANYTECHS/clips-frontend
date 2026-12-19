import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ThemeToggle from "./ThemeToggle";

// #1584 — renderToStaticMarkup never runs useEffect, so this only exercises
// the initial ("dark") render: the live region and aria-pressed structure
// are present, matching the component's useState default.
describe("ThemeToggle accessibility", () => {
  it("renders an aria-live=polite status region for the theme announcement", () => {
    const html = renderToStaticMarkup(<ThemeToggle />);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="status"');
  });

  it("the toggle button's aria-pressed reflects the current (default dark) theme", () => {
    const html = renderToStaticMarkup(<ThemeToggle />);
    expect(html).toContain('aria-pressed="true"');
  });
});
