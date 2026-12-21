import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import BackgroundGlow from "./BackgroundGlow";

// #1594 — the issue describes BackgroundGlow as having a CSS animation that
// should respect prefers-reduced-motion. Reading the component (and its only
// commit, the repo's initial generated one) shows it has never had any
// `animate-*`/`transition-*` class or keyframe — it's static blurred divs.
// There is no motion for useReducedMotion() to gate, so there was nothing to
// fix; this pins that fact instead of wiring a no-op hook call or inventing
// motion just to then disable it.
describe("BackgroundGlow has no animation to reduce", () => {
  it.each(["landing", "dashboard", "simple"] as const)(
    "renders no animate-*/transition-* classes for the %s variant",
    (variant) => {
      const html = renderToStaticMarkup(<BackgroundGlow variant={variant} />);
      expect(html).not.toMatch(/\banimate-/);
      expect(html).not.toMatch(/\btransition-/);
    },
  );
});
