"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
export const THEME_STORAGE_KEY = "evolve-theme";

/**
 * Runs inline in <head> before the page paints, so there is no flash of the wrong theme.
 * Uses the choice made during this visit, otherwise the device setting. The choice is kept in
 * sessionStorage, so the next visit follows the device again. Also clears the old saved choice
 * (localStorage), so people who pressed the switch before follow their device again too.
 */
export const themeScript = `(function(){try{localStorage.removeItem("${THEME_STORAGE_KEY}");var s=sessionStorage.getItem("${THEME_STORAGE_KEY}");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export function applyTheme(theme: Theme, persist = true) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  if (persist) {
    try {
      sessionStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* private mode: the choice just isn't remembered */
    }
  }
}

export function hasSavedTheme() {
  try {
    return sessionStorage.getItem(THEME_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** true when dark mode is active. Re-renders when the theme changes. */
export function useIsDark() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}
