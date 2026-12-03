// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import colors from "tailwindcss/colors";
import plugin from "tailwindcss/plugin";

// Every colour class reads its colour from a `--tt-<family>-<shade>` variable
// that defaults to Tailwind's own value, so a theme can recolour the whole app
// (opacity variants included) by setting variables. See builtInThemes.ts.
const FAMILIES = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
];

const fromVar = (name) => `rgb(var(--tt-${name}) / <alpha-value>)`;
const toRgb = (hex) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(" ");

const defaults = { white: "#ffffff", black: "#000000" };
for (const family of FAMILIES) {
  for (const [shade, hex] of Object.entries(colors[family])) {
    defaults[`${family}-${shade}`] = hex;
  }
}

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "selector",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx,svelte}"],
  theme: {
    extend: {
      colors: {
        white: fromVar("white"),
        black: fromVar("black"),
        ...Object.fromEntries(
          FAMILIES.map((family) => [
            family,
            Object.fromEntries(
              Object.keys(colors[family]).map((shade) => [
                shade,
                fromVar(`${family}-${shade}`),
              ]),
            ),
          ]),
        ),
      },
      fontFamily: {
        poppins: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      animation: {
        modalf: "modalf 0.15s ease-in-out",
      },
      keyframes: {
        modalf: {
          "0%": { transform: "scale(0)" },
          "100%": { transform: "scale(1)" },
        },
      },
    },
  },
  plugins: [
    plugin(({ addBase }) =>
      addBase({
        ":root": Object.fromEntries(
          Object.entries(defaults).map(([name, hex]) => [
            `--tt-${name}`,
            toRgb(hex),
          ]),
        ),
      }),
    ),
  ],
};
