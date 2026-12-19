"use client";

import React, { useEffect, useState } from "react";
import Moon from "lucide-react/dist/esm/icons/moon";
import Sun from "lucide-react/dist/esm/icons/sun";
import { getTheme, setTheme, initTheme, type Theme } from "@/lib/theme";

/** Issue #1382 — dashboard dark/light mode toggle. */
export default function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme>("dark");
  // #1584: a visual-only theme change gives screen-reader users no way to
  // confirm the new state without inspecting the page. announcement text
  // changes on every theme change (this button or clipcash_theme_changed
  // from elsewhere), so the live region always reflects the current state.
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    initTheme();
    setThemeState(getTheme());
    const onChange = () => {
      const next = getTheme();
      setThemeState(next);
      setAnnouncement(next === "dark" ? "Dark mode enabled" : "Light mode enabled");
    };
    window.addEventListener("clipcash_theme_changed", onChange);
    return () => window.removeEventListener("clipcash_theme_changed", onChange);
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setThemeState(next);
    setAnnouncement(next === "dark" ? "Dark mode enabled" : "Light mode enabled");
  };

  return (
    <>
      <button
        onClick={toggle}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        aria-pressed={theme === "dark"}
        title={theme === "dark" ? "Light mode" : "Dark mode"}
        className="p-2 rounded-lg text-[#90A89C] hover:text-[#F4F7EF] hover:bg-white/5 transition-colors"
      >
        {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </>
  );
}
