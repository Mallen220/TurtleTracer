// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
// Applies the chosen colour theme, font size and corner style to the document.
import type { Settings } from "../types";
import { POTATO_THEME_CSS } from "../utils/potatoTheme";
import { findTheme, themeClass } from "../utils/builtInThemes";

const CUSTOM_STYLE_ID = "custom-theme-style";
const POTATO_ROBOT_IMAGE = "/JefferyThePotato.png";

// Class added for the active CSS theme so its CSS can be scoped.
let customThemeClass: string | null = null;

function isPotatoMode(settings: Settings): boolean {
  const now = new Date();
  const isAprilFools = now.getMonth() === 3 && now.getDate() === 1;
  return settings.robotImage === POTATO_ROBOT_IMAGE || isAprilFools;
}

function setCustomStyle(css: string | null) {
  document.getElementById(CUSTOM_STYLE_ID)?.remove();
  if (css === null) return;
  const style = document.createElement("style");
  style.id = CUSTOM_STYLE_ID;
  style.textContent = css;
  document.head.appendChild(style);
}

function setCustomThemeClass(className: string | null) {
  const root = document.documentElement;
  if (customThemeClass && customThemeClass !== className) {
    root.classList.remove(customThemeClass);
  }
  if (className) root.classList.add(className);
  customThemeClass = className;
}

// The settings to reapply when the system switches light or dark, while the
// theme is "auto".
let followed: Settings | null = null;
let systemTheme: MediaQueryList | undefined;

function followSystemTheme(settings: Settings | null) {
  followed = settings;
  if (systemTheme || !settings) return;
  systemTheme = globalThis.matchMedia("(prefers-color-scheme: dark)");
  systemTheme.addEventListener?.("change", () => {
    if (followed) applyTheme(followed);
  });
}

/**
 * Applies `settings.theme`: "light", "dark", "auto" (follow the OS) or the
 * name of a built-in CSS theme.
 */
export function applyTheme(settings: Settings) {
  const root = document.documentElement;

  if (isPotatoMode(settings)) {
    setCustomStyle(POTATO_THEME_CSS);
    setCustomThemeClass(null);
    // The potato styles are written on top of the light theme.
    root.classList.remove("dark");
    root.classList.add("potato-mode");
    return;
  }
  root.classList.remove("potato-mode");

  const theme = settings.theme || "auto";
  followSystemTheme(theme === "auto" ? settings : null);
  const custom = findTheme(theme);
  if (custom) {
    setCustomStyle(custom.css);
    setCustomThemeClass(themeClass(theme));
    // Each CSS theme is written on top of light or dark mode.
    root.classList.toggle("dark", custom.dark);
    return;
  }

  setCustomStyle(null);
  setCustomThemeClass(null);
  const dark =
    theme === "dark" ||
    (theme === "auto" &&
      globalThis.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
}

export function applyFontSize(settings: Settings) {
  document.documentElement.style.fontSize = `${settings.programFontSize || 100}%`;
}
