import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/components/QueryProvider", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="query">{children}</div>
  ),
}));
vi.mock("@/components/I18nProvider", () => ({
  I18nProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="i18n">{children}</div>
  ),
}));
vi.mock("@/components/WalletProvider", () => ({
  WalletProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="wallet">{children}</div>
  ),
}));
vi.mock("@/components/AuthProvider", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="auth">{children}</div>
  ),
}));
vi.mock("@/components/shared/ToastProvider", () => ({
  ToastProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="toast">{children}</div>
  ),
}));

import { Providers } from "./Providers";

describe("Providers", () => {
  it("renders children inside the documented provider nesting", () => {
    const markup = renderToStaticMarkup(
      <Providers>
        <button type="button">Continue</button>
      </Providers>,
    );
    expect(markup).toContain('data-testid="query"');
    expect(markup).toContain('data-testid="i18n"');
    expect(markup).toContain('data-testid="wallet"');
    expect(markup).toContain('data-testid="auth"');
    expect(markup).toContain('data-testid="toast"');
    expect(markup).toContain("Continue");
  });
});
