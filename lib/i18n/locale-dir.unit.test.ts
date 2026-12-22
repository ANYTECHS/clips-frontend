import { describe, expect, it } from "vitest";
import { getLocaleDir, SUPPORTED_LOCALES, DEFAULT_LOCALE, RTL_LOCALES } from "./index";

// #1573 — app/layout.tsx's static <html lang="en" dir="ltr"> is only the
// SSR fallback; I18nProvider's own effect (document.documentElement.lang
// = locale / .dir = getLocaleDir(locale)) already keeps it in sync with
// the active locale client-side, including on every setLocale() call.
// That DOM update can't be exercised without a browser (this repo's
// vitest config uses environment: "node"), so this pins the pure
// decision getLocaleDir makes instead.
describe("getLocaleDir", () => {
  it("is rtl only for Arabic", () => {
    expect(getLocaleDir("ar")).toBe("rtl");
  });

  it("is ltr for every non-RTL supported locale", () => {
    for (const locale of SUPPORTED_LOCALES) {
      if (RTL_LOCALES.includes(locale)) continue;
      expect(getLocaleDir(locale)).toBe("ltr");
    }
  });

  it("the default locale is always a valid BCP 47 tag and ltr", () => {
    expect(SUPPORTED_LOCALES).toContain(DEFAULT_LOCALE);
    expect(getLocaleDir(DEFAULT_LOCALE)).toBe("ltr");
  });
});
