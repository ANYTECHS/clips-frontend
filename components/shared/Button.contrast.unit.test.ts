// Issue #1376 — WCAG AA contrast checks for Button variants.
// Dashboard surfaces use #020D08 / #042413 backgrounds; secondary/ghost text
// must reach 4.5:1 for normal text.
//
// This file's name didn't match vitest.unit.config.ts's include glob
// (`**/*.unit.test.ts`) and had no test-framework imports (no `globals: true`
// in this repo's vitest config) — it had never actually run. Renamed from
// Button.contrast.test.ts and given the missing imports below, the same
// never-run pattern found elsewhere in this codebase (e.g. lib/cors.test.ts).

import { describe, expect, it } from "vitest";

function lum(hex: string): number {
  const c = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const f = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(fg: string, bg: string): number {
  const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

const BG = "#042413"; // dashboard card background
const BG_DEEP = "#020D08"; // app background

// Mirrors components/shared/Button.tsx variantClasses.
const VARIANTS: Record<string, { fg: string; bg: string }> = {
  primary:   { fg: "#020D08", bg: "#B6FF4A" },
  secondary: { fg: "#F4F7EF", bg: "#06351C" },
  outline:   { fg: "#B6FF4A", bg: BG },
  ghost:     { fg: "#DCE8E0", bg: BG },
  danger:    { fg: "#f87171", bg: "#1f0d0d" }, // red-500/10 over dark
  link:      { fg: "#B6FF4A", bg: BG_DEEP },
};

describe("Button variant contrast (WCAG AA)", () => {
  for (const [name, v] of Object.entries(VARIANTS)) {
    it(`${name} text meets 4.5:1 on its background`, () => {
      expect(contrastRatio(v.fg, v.bg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("ghost text also passes on the deeper app background", () => {
    expect(contrastRatio(VARIANTS.ghost.fg, BG_DEEP)).toBeGreaterThanOrEqual(4.5);
  });
});

// Issue #1586 — audits every #B6FF4A/#020D08 pairing actually used in the
// codebase for small (normal-weight) text, not just Button's own variants.
// Both orientations are checked: the skip link (app/layout.tsx) is
// #020D08 text on a #B6FF4A background, while the outline/link Button
// variants and most small accent text go the other way, #B6FF4A on a dark
// background (#020D08, #042413 or #06351C). Every pairing clears WCAG AA
// by a wide margin (16:1 on the deepest background), well past the 4.5:1
// normal-text threshold this issue asks about — no colour needed changing.
describe("#B6FF4A brand accent contrast audit (WCAG AA, issue #1586)", () => {
  const GREEN = "#B6FF4A";
  const DARKEST = "#020D08"; // app background; skip-link text sits ON this green
  const CARD = "#042413";
  const PANEL = "#06351C";

  it("the skip link's dark text on its green background passes", () => {
    expect(contrastRatio(DARKEST, GREEN)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([DARKEST, CARD, PANEL])(
    "green accent text on %s passes for normal (non-large) text",
    (bg) => {
      expect(contrastRatio(GREEN, bg)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
