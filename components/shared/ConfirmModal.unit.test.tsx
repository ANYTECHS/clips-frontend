import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ConfirmModal from "./ConfirmModal";

// #1578 — renderToStaticMarkup never runs effects, so the actual Tab-cycling
// and focus-restore-on-close behavior (lib/useFocusTrap.ts, already wired in
// below via `useFocusTrap(isOpen)`) can't be exercised without jsdom. What's
// verifiable statically is the dialog's own ARIA contract and that it's the
// same element useFocusTrap's ref is attached to.
describe("ConfirmModal accessibility", () => {
  it("renders a labeled, modal dialog", () => {
    const html = renderToStaticMarkup(
      <ConfirmModal
        isOpen
        onClose={() => {}}
        onConfirm={() => {}}
        title="Delete clip?"
        message="This can't be undone."
      />
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="confirm-modal-title"');
    expect(html).toContain('id="confirm-modal-title"');
    expect(html).toContain("Delete clip?");
  });

  it("renders nothing when closed", () => {
    const html = renderToStaticMarkup(
      <ConfirmModal
        isOpen={false}
        onClose={() => {}}
        onConfirm={() => {}}
        title="Delete clip?"
        message="This can't be undone."
      />
    );

    expect(html).toBe("");
  });
});
