import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/components/shared/ToastProvider", () => ({
  useToast: () => ({ toast: () => {} }),
}));

import CopyButton from "./CopyButton";

// #1595 — CopyButton already renders a role="status" aria-live="polite" region
// that announces "Copied" (lib/hooks/useCopyToClipboard.ts clears it after
// COPY_FEEDBACK_MS = 2000ms). There was nothing to fix; this pins that shape
// against the initial (not-yet-copied) render, since renderToStaticMarkup
// never runs the effect/timeout that would flip `copied` to true.
describe("CopyButton accessibility", () => {
  it("renders a polite status live region for the copy announcement", () => {
    const html = renderToStaticMarkup(<CopyButton value="hello" />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
  });

  it("uses the label prop as the button's accessible name", () => {
    const html = renderToStaticMarkup(<CopyButton value="hello" label="Copy API key" />);
    expect(html).toContain('aria-label="Copy API key"');
  });
});
