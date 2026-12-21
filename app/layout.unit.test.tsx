import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Mirrors Providers.test.unit.test.tsx's own mocking convention — the real
// providers aren't safe to render standalone outside a full app context.
vi.mock("@/components/providers/Providers", () => ({
  Providers: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="providers">{children}</div>
  ),
}));

import RootLayout from "./layout";

// #1574 — confirms the skip-nav link is the first focusable-looking
// element in the server-rendered markup. A real Tab-press / activeElement
// assertion needs a browser (Playwright or jsdom); this repo's vitest
// config uses environment: "node" (no DOM, no Playwright configured), so
// this is the strongest check available without adding either.
describe("RootLayout skip-navigation order", () => {
  it("places the skip-nav link before any other focusable element in the markup", () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <button type="button">Page action</button>
        <a href="/somewhere">Page link</a>
      </RootLayout>,
    );

    const hrefIndex = html.indexOf('href="#main-content"');
    expect(hrefIndex).toBeGreaterThan(-1);
    // The <a ...> tag's own start, found by searching backward from its
    // href attribute — this is the skip link's position, not its text.
    const skipLinkTagStart = html.lastIndexOf("<a", hrefIndex);
    expect(skipLinkTagStart).toBeGreaterThan(-1);

    // Every other <a>/<button>/<input>/<select>/<textarea> open-tag in the
    // document must come after the skip link's own tag.
    const focusableTagPattern = /<(a|button|input|select|textarea)\b/g;
    let match: RegExpExecArray | null;
    let otherTagCount = 0;
    while ((match = focusableTagPattern.exec(html)) !== null) {
      if (match.index === skipLinkTagStart) continue;
      otherTagCount++;
      expect(match.index).toBeGreaterThan(skipLinkTagStart);
    }
    // Sanity: the test child elements above must actually have been found,
    // or this assertion would pass vacuously.
    expect(otherTagCount).toBeGreaterThan(0);
  });

  it("the skip link points at the #main-content landmark, which exists in the markup", () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>content</p>
      </RootLayout>,
    );
    expect(html).toContain('id="main-content"');
  });
});
