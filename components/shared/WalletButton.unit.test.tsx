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

describe("WalletButton loading state", () => {
  it("has aria-busy=false and no connecting label while idle, but renders the live region", () => {
    vi.mocked(useWallet).mockReturnValue(baseWallet as any);
    const html = renderToStaticMarkup(<WalletButton />);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-busy="false"');
    expect(html).not.toContain("Connecting wallet...");
  });

  it("sets aria-busy=true and an accessible connecting label while connecting", () => {
    vi.mocked(useWallet).mockReturnValue({ ...baseWallet, isConnecting: true } as any);
    const html = renderToStaticMarkup(<WalletButton />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Connecting wallet..."');
  });
});
