import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import { DEFAULT_LOCALE, getLocaleDir } from "@/lib/i18n";

export const metadata: Metadata = {
  metadataBase: new URL("https://enclips.ai"),
  icons: {
    icon: [{ url: "/logo.webp", type: "image/webp" }],
    shortcut: "/logo.webp",
    apple: "/logo.webp",
  },
  title: "enclips - AI Clipping",
  description: "Turn 1 long video into 100+ viral clips. Preview, pick, post & mint.",
  keywords: ["enclips", "AI clipping", "viral videos", "video editing", "content creation", "SaaS", "video shorts"],
  authors: [{ name: "enclips Team" }],
  openGraph: {
    title: "enclips - AI Clipping",
    description: "Turn 1 long video into 100+ viral clips. Preview, pick, post & mint.",
    url: "https://enclips.ai",
    siteName: "enclips",
    images: [
      {
        url: "/og-image.webp",
        type: "image/webp",
        width: 1200,
        height: 630,
        alt: "enclips AI Clipping",
      },
      {
        url: "/og-image.avif",
        type: "image/avif",
        width: 1200,
        height: 630,
        alt: "enclips AI Clipping",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "enclips - AI Clipping",
    description: "Turn 1 long video into 100+ viral clips. Preview, pick, post & mint.",
    images: ["/og-image.webp"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The server renders the default locale; I18nProvider then syncs
  // <html lang/dir> to the user's active locale on the client.
  const locale = DEFAULT_LOCALE;
  return (
    <html lang={locale} dir={getLocaleDir(locale)} suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <ServiceWorkerRegistration />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#B6FF4A] focus:text-[#020D08] focus:rounded-lg focus:font-bold"
        >
          Skip to content
        </a>
        <div className="radial-bg" />
        <Providers>
          <div id="main-content" tabIndex={-1} className="outline-none">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
