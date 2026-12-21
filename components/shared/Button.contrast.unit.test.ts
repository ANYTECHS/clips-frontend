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

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  return [r, g, b];
}

function lumFromRgb([r, g, b]: [number, number, number]): number {
  const f = (v: number) => {
    const n = v / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function lum(hex: string): number {
  return lumFromRgb(hexToRgb(hex));
}

export function contrastRatio(fg: string, bg: string): number {
  const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Alpha-blends `fg` (e.g. Tailwind's `/60`) over `bg`, both #rrggbb, returning an opaque #rrggbb. */
function blendOver(fg: string, bg: string, alpha: number): string {
  const [fr, fg_, fb] = hexToRgb(fg);
  const [br, bgG, bb] = hexToRgb(bg);
  const mix = (f: number, b: number) => Math.round(alpha * f + (1 - alpha) * b);
  const toHex = (v: number) => v.toString(16).padStart(2, "0");
  return `#${toHex(mix(fr, br))}${toHex(mix(fg_, bgG))}${toHex(mix(fb, bb))}`;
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

// Issue #1575 — focus-visible ring (Button.tsx's `base`:
// focus-visible:ring-2 focus-visible:ring-[#B6FF4A]/60 focus-visible:ring-offset-2
// focus-visible:ring-offset-[#020D08]`) must stand out from whatever it sits
// against by at least 3:1 (WCAG 2.1 SC 2.4.7 / 1.4.11), accounting for its 60%
// opacity rather than assuming the ring color at full strength.
describe('Button focus-visible ring contrast (WCAG AA, 3:1, issue #1575)', () => {
  const RING_COLOR = '#B6FF4A';
  const RING_ALPHA = 0.6;
  const ADJACENT_BACKGROUNDS = [BG_DEEP, BG, '#06351C'];

  it.each(ADJACENT_BACKGROUNDS)('the ring at 60%% opacity passes 3:1 against %s', (bg) => {
    const blended = blendOver(RING_COLOR, bg, RING_ALPHA);
    expect(contrastRatio(blended, bg)).toBeGreaterThanOrEqual(3);
  });
});
