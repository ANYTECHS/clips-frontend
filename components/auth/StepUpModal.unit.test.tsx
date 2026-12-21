import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import StepUpModal from "./StepUpModal";
import { fieldErrorProps } from "@/components/shared/FieldError";

const user = { email: "merchant@example.com", stellarAddress: "GTEST" } as any;

// #1580 — there is no jsdom in this project's vitest "node" environment, and
// `renderToStaticMarkup` never runs effects/event handlers, so the submit
// flow that actually sets a non-empty `error` can't be driven here. What is
// verifiable without a DOM: the password input and the FieldError it's
// paired with share one id, and `fieldErrorProps` (the helper that wires
// aria-invalid/aria-describedby onto the input) has the right contract for
// both the valid and invalid cases.
describe("StepUpModal password field error association", () => {
  it("shares one id between the password input's aria-describedby target and the rendered FieldError", () => {
    const html = renderToStaticMarkup(
      <StepUpModal isOpen user={user} onClose={() => {}} onVerified={() => {}} />
    );

    expect(html).toContain('id="stepup-password-error"');
  });

  it("does not mark the password field invalid while there is no error yet", () => {
    const html = renderToStaticMarkup(
      <StepUpModal isOpen user={user} onClose={() => {}} onVerified={() => {}} />
    );

    // No error has been set yet (renderToStaticMarkup never runs the submit
    // handler), so fieldErrorProps(id, false) must omit both attributes.
    expect(html).not.toContain("aria-invalid");
    expect(html).not.toContain("aria-describedby");
    // The live region itself still renders (empty, sr-only) so a later error is announced.
    expect(html).toContain('role="alert"');
  });

  it("renders nothing for a wallet-only user (no password field to associate)", () => {
    const walletOnlyUser = { email: null, stellarAddress: "GTEST" } as any;
    const html = renderToStaticMarkup(
      <StepUpModal isOpen user={walletOnlyUser} onClose={() => {}} onVerified={() => {}} />
    );

    expect(html).not.toContain("<input");
    expect(html).toContain('id="stepup-password-error"');
  });
});

describe("fieldErrorProps", () => {
  it("wires aria-invalid and aria-describedby when the field is invalid", () => {
    expect(fieldErrorProps("stepup-password-error", true)).toEqual({
      "aria-invalid": true,
      "aria-describedby": "stepup-password-error",
    });
  });

  it("omits both attributes when the field is valid", () => {
    expect(fieldErrorProps("stepup-password-error", false)).toEqual({
      "aria-invalid": undefined,
      "aria-describedby": undefined,
    });
  });
});
