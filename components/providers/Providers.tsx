"use client";

import React from "react";
import QueryProvider from "@/components/QueryProvider";
import { I18nProvider } from "@/components/I18nProvider";
import { WalletProvider } from "@/components/WalletProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { ToastProvider } from "@/components/shared/ToastProvider";

/**
 * Provider nesting order:
 * 1. QueryProvider supplies shared data/cache infrastructure.
 * 2. I18nProvider supplies localized text and must wrap UI-facing providers.
 * 3. WalletProvider supplies Stellar state used by auth/wallet consumers.
 * 4. AuthProvider supplies authenticated session state.
 * 5. ToastProvider remains innermost so all UI descendants can show feedback.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <I18nProvider>
        <WalletProvider>
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </WalletProvider>
      </I18nProvider>
    </QueryProvider>
  );
}
