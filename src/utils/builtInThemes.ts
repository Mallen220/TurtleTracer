// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
// Themes that ship with the app. Each is drawn on top of the dark theme and
// scoped by an `html.theme-<name>` class (see appearance.ts).

const solarized = {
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

const solarizedLightCss = `
/* Solarized Light Theme */
html.theme-solarized-light,
html.theme-solarized-light body {
  background-color: ${solarized.base3} !important;
  color: ${solarized.base00} !important;
}

/* Surface / Panels */
html.theme-solarized-light .bg-white,
html.theme-solarized-light .bg-neutral-50,
html.theme-solarized-light .bg-neutral-100 {
  background-color: ${solarized.base2} !important;
}
html.theme-solarized-light .bg-neutral-200,
html.theme-solarized-light .bg-neutral-300,
html.theme-solarized-light .bg-neutral-400 {
  background-color: ${solarized.base1} !important;
}

/* Borders */
html.theme-solarized-light .border-neutral-200,
html.theme-solarized-light .border-neutral-300,
html.theme-solarized-light .border-neutral-400,
html.theme-solarized-light .border-neutral-500 {
  border-color: ${solarized.base1} !important;
}

/* Text */
html.theme-solarized-light .text-neutral-900,
html.theme-solarized-light .text-black {
  color: ${solarized.base00} !important;
}
html.theme-solarized-light .text-neutral-700,
html.theme-solarized-light .text-neutral-800 {
  color: ${solarized.base01} !important;
}
html.theme-solarized-light .text-neutral-500,
html.theme-solarized-light .text-neutral-600 {
  color: ${solarized.base0} !important;
}

/* Interactive Accent Colors */
html.theme-solarized-light .bg-blue-500,
html.theme-solarized-light .bg-sky-500,
html.theme-solarized-light .bg-indigo-500 {
  background-color: ${solarized.blue} !important;
}
html.theme-solarized-light .text-blue-500,
html.theme-solarized-light .text-sky-500,
html.theme-solarized-light .text-indigo-500 {
  color: ${solarized.blue} !important;
}
html.theme-solarized-light .border-blue-500,
html.theme-solarized-light .border-indigo-500 {
  border-color: ${solarized.blue} !important;
}
html.theme-solarized-light .ring-blue-500,
html.theme-solarized-light .ring-indigo-500,
html.theme-solarized-light .focus\\:ring-blue-500:focus,
html.theme-solarized-light .focus\\:ring-indigo-500:focus {
  --tw-ring-color: ${solarized.blue} !important;
}

/* Selection */
html.theme-solarized-light ::selection {
  background-color: rgba(38, 139, 210, 0.2);
  color: ${solarized.base03};
}
`;

const solarizedDarkCss = `
/* Solarized Dark Theme */
html.theme-solarized-dark,
html.theme-solarized-dark body {
  background-color: ${solarized.base03} !important;
  color: ${solarized.base0} !important;
}

/* Surface / Panels */
html.theme-solarized-dark .bg-white,
html.theme-solarized-dark .bg-neutral-50,
html.theme-solarized-dark .bg-neutral-100 {
  background-color: ${solarized.base02} !important;
}
html.theme-solarized-dark .bg-neutral-200,
html.theme-solarized-dark .bg-neutral-300,
html.theme-solarized-dark .bg-neutral-400 {
  background-color: ${solarized.base01} !important;
}

/* Borders */
html.theme-solarized-dark .border-neutral-200,
html.theme-solarized-dark .border-neutral-300,
html.theme-solarized-dark .border-neutral-400,
html.theme-solarized-dark .border-neutral-500 {
  border-color: ${solarized.base01} !important;
}

/* Text */
html.theme-solarized-dark .text-neutral-100,
html.theme-solarized-dark .text-white {
  color: ${solarized.base0} !important;
}
html.theme-solarized-dark .text-neutral-200,
html.theme-solarized-dark .text-neutral-300 {
  color: ${solarized.base1} !important;
}
html.theme-solarized-dark .text-neutral-400,
html.theme-solarized-dark .text-neutral-500 {
  color: ${solarized.base00} !important;
}

/* Interactive Accent Colors */
html.theme-solarized-dark .bg-blue-500,
html.theme-solarized-dark .bg-sky-500,
html.theme-solarized-dark .bg-indigo-500 {
  background-color: ${solarized.blue} !important;
}
html.theme-solarized-dark .text-blue-500,
html.theme-solarized-dark .text-sky-500,
html.theme-solarized-dark .text-indigo-500 {
  color: ${solarized.blue} !important;
}
html.theme-solarized-dark .border-blue-500,
html.theme-solarized-dark .border-indigo-500 {
  border-color: ${solarized.blue} !important;
}
html.theme-solarized-dark .ring-blue-500,
html.theme-solarized-dark .ring-indigo-500,
html.theme-solarized-dark .focus\\:ring-blue-500:focus,
html.theme-solarized-dark .focus\\:ring-indigo-500:focus {
  --tw-ring-color: ${solarized.blue} !important;
}

/* Selection */
html.theme-solarized-dark ::selection {
  background-color: rgba(38, 139, 210, 0.25);
  color: ${solarized.base3};
}
`;

const pinkCss = `
/* Global Backgrounds */
html.dark body,
html.dark .bg-neutral-900,
html.dark .dark\\:bg-neutral-900 {
    background-color: #2a0a18 !important; /* Deepest Pink/Black */
}

html.dark .bg-neutral-800,
html.dark .dark\\:bg-neutral-800 {
    background-color: #4a0e22 !important; /* Deep Pink panel */
}

html.dark .bg-neutral-700,
html.dark .dark\\:bg-neutral-700 {
    background-color: #6d1533 !important;
}

/* Interactive Elements */
html.dark .hover\\:bg-neutral-800:hover,
html.dark .dark\\:hover\\:bg-neutral-800:hover {
    background-color: #6d1533 !important;
}
html.dark .hover\\:bg-neutral-700:hover,
html.dark .dark\\:hover\\:bg-neutral-700:hover {
    background-color: #891d41 !important;
}

/* Borders */
html.dark .border-neutral-800,
html.dark .dark\\:border-neutral-800,
html.dark .border-neutral-700,
html.dark .dark\\:border-neutral-700,
html.dark .border-neutral-600,
html.dark .dark\\:border-neutral-600,
html.dark .border-neutral-500,
html.dark .dark\\:border-neutral-500 {
    border-color: #831843 !important;
}

/* Text Colors */
html.dark .text-neutral-100,
html.dark .dark\\:text-neutral-100,
html.dark .text-white,
html.dark .dark\\:text-white {
    color: #ffe4e6 !important; /* Rose 100 */
}

html.dark .text-neutral-200,
html.dark .dark\\:text-neutral-200,
html.dark .text-neutral-300,
html.dark .dark\\:text-neutral-300 {
    color: #fecdd3 !important; /* Rose 200 */
}

html.dark .text-neutral-400,
html.dark .dark\\:text-neutral-400,
html.dark .text-neutral-500,
html.dark .dark\\:text-neutral-500 {
    color: #fda4af !important; /* Rose 300 */
}

/* Accents (Blue, Indigo, Purple -> Hot Pink) */
.bg-blue-500, .bg-blue-600, .bg-indigo-500, .bg-purple-500, .bg-purple-600 {
    background-color: #ec4899 !important; /* Pink 500 */
}

.text-blue-500, .text-blue-600, .text-indigo-500, .text-purple-500, .text-purple-400 {
    color: #f472b6 !important; /* Pink 400 */
}

.border-blue-500, .border-indigo-500, .border-purple-500 {
    border-color: #ec4899 !important;
}

.ring-blue-500, .ring-indigo-500, .ring-purple-500,
.focus\\:ring-blue-500:focus, .focus\\:ring-indigo-500:focus {
    --tw-ring-color: #ec4899 !important;
}

/* Selection */
::selection {
    background-color: #fce7f3;
    color: #831843;
}
`;

export const BUILT_IN_THEMES = [
  { name: "Solarized Light", css: solarizedLightCss },
  { name: "Solarized Dark", css: solarizedDarkCss },
  { name: "Pink", css: pinkCss },
];

/** The `theme` setting values that aren't CSS themes. */
const BASE_THEMES = ["auto", "light", "dark"];

/** The class put on <html> while `name` is the theme. */
export const themeClass = (name: string) =>
  `theme-${name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`;

/** The built-in CSS theme called `name`, if there is one. */
export const findTheme = (name: string) =>
  BUILT_IN_THEMES.find((t) => t.name === name);

/** Whether the `theme` setting names a theme that exists. */
export const isKnownTheme = (name: string) =>
  BASE_THEMES.includes(name) || !!findTheme(name);
