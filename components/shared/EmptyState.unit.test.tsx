import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import EmptyState from "./EmptyState";

// #1591 — every illustration here is an inline <svg aria-hidden="true">
// already (no <img>, so the alt="" requirement doesn't apply). There was
// nothing to fix; pins that each variant is hidden from assistive tech.
describe("EmptyState illustrations are hidden from assistive technology", () => {
  it.each(["clips", "projects", "earnings", "generic"] as const)(
    "the %s illustration's <svg> has aria-hidden=true",
    (illustration) => {
      const html = renderToStaticMarkup(<EmptyState illustration={illustration} title="Nothing here yet" />);
      const svgStart = html.indexOf("<svg");
      const svgTagEnd = html.indexOf(">", svgStart);
      const svgOpenTag = html.slice(svgStart, svgTagEnd);
      expect(svgOpenTag).toContain('aria-hidden="true"');
    },
  );
});
