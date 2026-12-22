import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/components/shared/ToastProvider", () => ({
  useToast: () => ({ toast: () => {} }),
}));

vi.mock("@/components/WalletProvider", () => ({
  useWallet: vi.fn(),
}));

vi.mock("@/components/AuthProvider", () => ({
  useAuth: () => ({ user: null, setUser: () => {} }),
}));

import { useWallet } from "@/components/WalletProvider";
import WalletButton from "./WalletButton";

const baseWallet = {
  address: null as string | null,
  isConnecting: false,
  connect: async () => {},
  openProfile: async () => {},
  disconnect: async () => {},
};

// #1576 — in `compact` mode the visible label span is `hidden` (display:none,
// which also drops it from the accessibility tree), leaving the connect
// button with only an icon and no accessible name at all. The connected
// (disconnect) button had the same gap plus a weak `title`-only fallback.
describe("WalletButton accessible names", () => {
  it("the connect button has an aria-label even when compact hides the visible text", () => {
    vi.mocked(useWallet).mockReturnValue(baseWallet as any);
    const html = renderToStaticMarkup(<WalletButton compact />);
    expect(html).toContain('aria-label="Connect Wallet"');
  });

  it("a custom label is reflected in the connect button's aria-label", () => {
    vi.mocked(useWallet).mockReturnValue(baseWallet as any);
    const html = renderToStaticMarkup(<WalletButton compact label="Link wallet" />);
    expect(html).toContain('aria-label="Link wallet"');
  });

  it("the connected (disconnect) button has an aria-label naming the address, even when compact", () => {
    vi.mocked(useWallet).mockReturnValue({
      ...baseWallet,
      address: "GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ",
    } as any);
    const html = renderToStaticMarkup(<WalletButton compact />);
    expect(html).toContain("aria-label=\"Disconnect wallet");
  });

  it("decorative icons are hidden from assistive technology", () => {
    vi.mocked(useWallet).mockReturnValue(baseWallet as any);
    const html = renderToStaticMarkup(<WalletButton />);
    expect(html).toContain('aria-hidden="true"');
  });
});
