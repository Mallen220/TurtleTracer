// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
// Themes that ship with the app. Each sets the `--tt-*` colour variables every
// Tailwind colour class reads (see tailwind.config.js), scoped by an
// `html.theme-<name>` class, on top of light or dark mode (see appearance.ts).

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** `from` moved `t` of the way to `to`. */
function mix(from: string, to: string, t: number) {
  const [a, b] = [rgb(from), rgb(to)];
  const channels = a.map((v, i) => Math.round(v + (b[i]! - v) * t));
  return `#${channels.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

interface Palette {
  /** White, black and Tailwind's grey shades, matched by lightness so light
   * and dark mode keep their contrast and only the hue changes. */
  greys: Record<string, string>;
  /** Tailwind colour family → the theme's colour for it. Families left out
   * keep Tailwind's own colours. */
  accents: Record<string, string>;
  selection: string;
}

/** An accent's tints (toward white) and shades (toward grey 950). Text shades
 * 400 and 600 keep 4.5:1 on the dark and light panels. */
function accentShades(accent: string, light: string, dark: string) {
  return {
    50: mix(light, accent, 0.08),
    100: mix(light, accent, 0.15),
    200: mix(light, accent, 0.25),
    300: mix(light, accent, 0.42),
    400: mix(light, accent, 0.6),
    500: accent,
    600: mix(accent, dark, 0.36),
    700: mix(accent, dark, 0.47),
    800: mix(accent, dark, 0.55),
    900: mix(accent, dark, 0.66),
    950: mix(accent, dark, 0.78),
  };
}

const GREY_FAMILIES = ["slate", "gray", "zinc", "neutral", "stone"];

function paletteCss(name: string, dark: boolean, p: Palette) {
  const { white, black, ...greys } = p.greys;
  const vars: [string, string][] = [
    ["white", white!],
    ["black", black!],
    ...GREY_FAMILIES.flatMap((family) =>
      Object.entries(greys).map(
        ([shade, hex]) => [`${family}-${shade}`, hex] as [string, string],
      ),
    ),
    ...Object.entries(p.accents).flatMap(([family, accent]) =>
      Object.entries(accentShades(accent, white!, greys["950"]!)).map(
        ([shade, hex]) => [`${family}-${shade}`, hex] as [string, string],
      ),
    ),
  ];
  const cls = themeClass(name);
  return `
html.${cls} {
  color-scheme: ${dark ? "dark" : "light"};
  ${vars.map(([v, hex]) => `--tt-${v}: ${rgb(hex).join(" ")};`).join("\n  ")}
}
html.${cls} ::selection {
  background-color: rgb(${rgb(p.selection).join(" ")} / 0.3);
}
`;
}

const s = {
  base03: "#002b36",
  base02: "#073642",
  base01: "#586e75",
  base00: "#657b83",
  base0: "#839496",
  base1: "#93a1a1",
  base2: "#eee8d5",
  base3: "#fdf6e3",
  yellow: "#b58900",
  orange: "#cb4b16",
  red: "#dc322f",
  magenta: "#d33682",
  violet: "#6c71c4",
  blue: "#268bd2",
  cyan: "#2aa198",
  green: "#859900",
};

// Solarized's base tones, and every colour family on its nearest accent.
const solarized: Palette = {
  greys: {
    white: s.base3,
    50: mix(s.base3, s.base2, 0.4),
    100: s.base2,
    200: mix(s.base2, s.base1, 0.2),
    300: mix(s.base2, s.base1, 0.4),
    400: s.base1,
    500: s.base01,
    600: mix(s.base01, s.base02, 0.3),
    700: mix(s.base01, s.base02, 0.55),
    800: s.base02,
    900: s.base03,
    950: mix(s.base03, "#000000", 0.3),
    black: mix(s.base03, "#000000", 0.45),
  },
  accents: {
    red: s.red,
    rose: s.red,
    orange: s.orange,
    amber: s.yellow,
    yellow: s.yellow,
    lime: s.green,
    green: s.green,
    emerald: s.green,
    teal: s.cyan,
    cyan: s.cyan,
    sky: s.blue,
    blue: s.blue,
    indigo: s.violet,
    violet: s.violet,
    purple: s.violet,
    fuchsia: s.magenta,
    pink: s.magenta,
  },
  selection: s.blue,
};

// Rose-tinted greys, with hot pink in place of the app's emerald and blue
// accents. Purple and pink stay as they are so Path and Rotate still differ,
// and red, amber and green keep their meaning (errors, warnings, success).
const hotPink = "#ec4899";
const pink: Palette = {
  greys: {
    white: "#fff8fb",
    50: "#fff0f5",
    100: "#fce4ed",
    200: "#f5d0de",
    300: "#e8b4c8",
    400: "#c98ba4",
    500: "#9b5c76",
    600: "#7a3f59",
    700: "#5c2a41",
    800: "#3f1a2c",
    900: "#2b0f1d",
    950: "#1c0812",
    black: "#12040b",
  },
  accents: Object.fromEntries(
    ["emerald", "sky", "blue", "indigo"].map((family) => [family, hotPink]),
  ),
  selection: hotPink,
};

export const BUILT_IN_THEMES = [
  ["Solarized Light", false, solarized],
  ["Solarized Dark", true, solarized],
  ["Light Pink", false, pink],
  ["Dark Pink", true, pink],
].map(([name, dark, palette]) => ({
  name: name as string,
  dark: dark as boolean,
  css: paletteCss(name as string, dark as boolean, palette as Palette),
}));

/** The `theme` setting values that aren't CSS themes. */
const BASE_THEMES = new Set(["auto", "light", "dark"]);

/** The class put on <html> while `name` is the theme. */
export function themeClass(name: string) {
  return `theme-${name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`;
}

/** The built-in CSS theme called `name`, if there is one. */
export const findTheme = (name: string) =>
  BUILT_IN_THEMES.find((t) => t.name === name);

/** Every `theme` setting value, in the order the theme toggle steps through. */
export const THEME_OPTIONS = [
  ...BASE_THEMES,
  ...BUILT_IN_THEMES.map((t) => t.name),
];

/**
 * The light or dark half of `current` (Solarized Light ↔ Solarized Dark), or
 * plain light or dark when it has none.
 */
export function themeForMode(current: string, dark: boolean) {
  const twin = dark
    ? current.replace("Light", "Dark")
    : current.replace("Dark", "Light");
  if (findTheme(twin)?.dark === dark) return twin;
  return dark ? "dark" : "light";
}

/** Whether the `theme` setting names a theme that exists. */
export const isKnownTheme = (name: string) =>
  BASE_THEMES.has(name) || !!findTheme(name);
