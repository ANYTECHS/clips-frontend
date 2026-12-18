"use client";

// Issue #1382 — theme management for the dashboard.
// Persists the user's choice in localStorage ("clipcash_theme"), respects the
// OS prefers-color-scheme by default, and toggles a `light` class on <html>.
// The app ships dark-first; the light theme is applied via .light overrides
// in globals.css scoped to dashboard surfaces.

export type Theme = "dark" | "light";

const STORAGE_KEY = "clipcash_theme";

let cachedTheme: Theme | undefined;
let storageListenerInstalled = false;

function isTheme(value: string | null): value is Theme {
  return value === "light" || value === "dark";
}

function notifyThemeChanged(): void {
  window.dispatchEvent(new Event("clipcash_theme_changed"));
}

function installStorageListener(): void {
  if (typeof window === "undefined" || storageListenerInstalled) return;

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    cachedTheme = isTheme(event.newValue) ? event.newValue : undefined;
    applyTheme(getTheme());
    notifyThemeChanged();
  });
  storageListenerInstalled = true;
}

export function getTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  installStorageListener();
  if (cachedTheme) return cachedTheme;

  const stored = window.localStorage.getItem(STORAGE_KEY);
  cachedTheme = isTheme(stored)
    ? stored
    : window.matchMedia?.("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  return cachedTheme;
}

export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("light", theme === "light");
  document.documentElement.style.colorScheme = theme;
}

export function setTheme(theme: Theme): void {
  installStorageListener();
  cachedTheme = theme;
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {}
  applyTheme(theme);
  notifyThemeChanged();
}

/** Initialise from storage/system preference — call once on mount. */
export function initTheme(): void {
  applyTheme(getTheme());
}
