import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// useFocusTrap touches document/window APIs inside a useEffect, which
// renderToStaticMarkup never runs, but it also calls useRef at the top level —
// stub it so importing the component under test doesn't need jsdom.
vi.mock("@/lib/useFocusTrap", () => ({
  useFocusTrap: () => ({ current: null }),
}));

import KeyboardShortcutsHelp from "./KeyboardShortcutsHelp";

// #1593 — already has role="dialog", aria-modal="true" and aria-labelledby
// pointing at its <h2>, a focus trap (lib/useFocusTrap.ts, which also
// restores focus to the trigger on close), and an Escape handler. There was
// nothing to fix. `initialOpen` is a new, default-false prop added only so
// this static-markup test can reach the open-state JSX (the component
// otherwise has no way to force it open without simulating a real "?"
// keydown, which needs a DOM renderToStaticMarkup doesn't provide).
describe("KeyboardShortcutsHelp dialog semantics", () => {
  it("renders role=dialog, aria-modal and aria-labelledby pointing at its heading when open", () => {
    const html = renderToStaticMarkup(<KeyboardShortcutsHelp initialOpen />);
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="shortcuts-help-title"');
    expect(html).toContain('id="shortcuts-help-title"');
  });

  it("renders nothing when closed, the default", () => {
    const html = renderToStaticMarkup(<KeyboardShortcutsHelp />);
    expect(html).toBe("");
  });
});
