import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import { DEFAULT_LOCALE, getLocaleDir } from "@/lib/i18n";

const SITE_TITLE = "enclips - AI Clipping";
const SITE_DESCRIPTION = "Turn 1 long video into 100+ viral clips. Preview, pick, post & mint.";
const OG_IMAGE_ALT = "enclips AI Clipping";

export const metadata: Metadata = {
  metadataBase: new URL("https://enclips.ai"),
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "16x16 32x32", type: "image/x-icon" }],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: ["enclips", "AI clipping", "viral videos", "video editing", "content creation", "SaaS", "video shorts"],
  authors: [{ name: "enclips Team" }],
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "https://enclips.ai",
    siteName: "enclips",
    images: [
      {
        url: "/og-image.png",
        type: "image/png",
        width: 1200,
        height: 630,
        alt: OG_IMAGE_ALT,
      },
      {
        url: "/og-image.webp",
        type: "image/webp",
        width: 1200,
        height: 630,
        alt: OG_IMAGE_ALT,
      },
      {
        url: "/og-image.avif",
        type: "image/avif",
        width: 1200,
        height: 630,
        alt: OG_IMAGE_ALT,
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/og-image.png", alt: OG_IMAGE_ALT }],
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
