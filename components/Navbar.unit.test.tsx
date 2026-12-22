import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

vi.mock("./AuthProvider", () => ({
  useAuth: () => ({ user: null, logout: () => {} }),
}));

import Navbar from "./Navbar";

// #1588 — the mobile menu toggle now exposes its state via aria-expanded and
// aria-controls, and the menu container carries a matching id and
// aria-hidden. renderToStaticMarkup never runs effects/click handlers, so
// only the default (closed, on mount) state is checked here; closing the
// menu also moves focus back to the toggle button (components/Navbar.tsx),
// which isn't observable without a real DOM.
describe("Navbar mobile menu toggle semantics", () => {
  it("the toggle button is collapsed and points at the menu by id on initial render", () => {
    const html = renderToStaticMarkup(<Navbar />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="navbar-mobile-menu"');
    expect(html).toContain('id="navbar-mobile-menu"');
    expect(html).toContain('aria-hidden="true"');
  });
});
