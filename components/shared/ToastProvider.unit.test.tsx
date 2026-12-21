import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ToastItem, type Toast } from "./ToastProvider";

/**
 * #1577 — ToastProvider's toast container had no ARIA live region at all.
 *
 * The issue asks for a test "using @testing-library/react", but that package
 * isn't a dependency of this project (and installing one wasn't in scope);
 * this repo's own vitest config also runs unit tests under the "node"
 * environment (no jsdom) for every `.unit.test.tsx` file, so a real RTL
 * render wouldn't work here regardless. Pins the same observable property —
 * the live-region role/aria-live reaching the rendered markup — via
 * renderToStaticMarkup instead. ToastItem is exported only for this test;
 * ToastProvider itself still only exports `useToast`.
 */
describe("ToastItem ARIA live region", () => {
  it.each(["success", "info", "loading"] as const)(
    "a %s toast uses role=status and aria-live=polite",
    (type) => {
      const toast: Toast = { id: "1", message: "Saved", type };
      const html = renderToStaticMarkup(<ToastItem toast={toast} onRemove={() => {}} />);
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-live="polite"');
    },
  );

  it("an error toast uses role=alert and aria-live=assertive", () => {
    const toast: Toast = { id: "2", message: "Something went wrong", type: "error" };
    const html = renderToStaticMarkup(<ToastItem toast={toast} onRemove={() => {}} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-live="assertive"');
  });

  it("the toast message text is present in the markup for either role", () => {
    const toast: Toast = { id: "3", message: "Upload complete", type: "success" };
    const html = renderToStaticMarkup(<ToastItem toast={toast} onRemove={() => {}} />);
    expect(html).toContain("Upload complete");
  });

  // #1576 — the dismiss button was icon-only (an <X>) with no accessible name.
  it("the dismiss button has an accessible label", () => {
    const toast: Toast = { id: "4", message: "Saved", type: "success" };
    const html = renderToStaticMarkup(<ToastItem toast={toast} onRemove={() => {}} />);
    expect(html).toContain('aria-label="Dismiss notification"');
  });
});
