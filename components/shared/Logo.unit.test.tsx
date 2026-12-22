import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Logo from "./Logo";

// #1597
describe("Logo accessible text alternative", () => {
  it("the simple variant's image has a meaningful alt", () => {
    const html = renderToStaticMarkup(<Logo variant="simple" />);
    expect(html).toContain('alt="enclips"');
  });

  it("the full (linked) variant names the link once, with the image decorative", () => {
    const html = renderToStaticMarkup(<Logo variant="full" />);
    expect(html).toContain('aria-label="enclips home"');
    // The image is decorative (aria-hidden, empty alt) so the link's own
    // aria-label is the only thing a screen reader announces — not the
    // image's alt plus the visible "en"/"clips" text as well.
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-hidden="true"');
  });
});
