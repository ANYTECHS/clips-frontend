import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}));

vi.mock("./AuthProvider", () => ({
  useAuth: () => ({ user: null, setUser: () => {} }),
}));

import AuthForm from "./AuthForm";

// #1589 — every input here already has a visible, properly-associated
// <label htmlFor>, with placeholder text as a supplementary hint rather
// than the sole label. There was nothing to fix; this pins that shape
// (htmlFor/id pairs resolve, and the label text differs from the
// placeholder) instead of adding an axe-core test — axe-core/jest-axe
// isn't a dependency of this project and installing one wasn't in scope.
describe("AuthForm field labelling", () => {
  it("login mode: every input has a label whose htmlFor matches its id", () => {
    const html = renderToStaticMarkup(<AuthForm mode="login" showWallet={false} />);
    for (const id of ["auth-email", "auth-password"]) {
      expect(html).toContain(`for="${id}"`);
      expect(html).toContain(`id="${id}"`);
    }
    // Placeholders are present but are not the only cue — real <label> text exists too.
    expect(html).toContain("Email address");
    expect(html).toContain("Password");
    expect(html).toContain('placeholder="name@company.com"');
  });

  it("signup mode: the full-name field is also labelled, not placeholder-only", () => {
    const html = renderToStaticMarkup(<AuthForm mode="signup" showWallet={false} />);
    expect(html).toContain('for="auth-fullname"');
    expect(html).toContain('id="auth-fullname"');
    expect(html).toContain("Full Name");
    expect(html).toContain('placeholder="Your full name"');
  });
});
