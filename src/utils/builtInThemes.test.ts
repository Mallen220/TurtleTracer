// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { findTheme, isKnownTheme, themeClass } from "./builtInThemes";

/** The `--tt-*` colour variables a theme sets, as [r, g, b]. */
function themeVars(name: string) {
  const css = findTheme(name)!.css;
  return Object.fromEntries(
    [...css.matchAll(/--tt-([\w-]+): (\d+) (\d+) (\d+);/g)].map((m) => [
      m[1],
      [m[2], m[3], m[4]].map(Number),
    ]),
  );
}

function contrast(a: number[], b: number[]) {
  const lum = (c: number[]) => {
    const [r, g, b] = c.map((v) => {
      const s = v / 255;
      return s <= 0.039_28 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("built-in themes", () => {
  it("knows the base and built-in themes", () => {
    expect(isKnownTheme("auto")).toBe(true);
    expect(isKnownTheme("Solarized Dark")).toBe(true);
    expect(isKnownTheme("Light Pink")).toBe(true);
    expect(isKnownTheme("Ocean")).toBe(false);
  });

  it("puts each theme on light or dark mode, scoped by its class", () => {
    expect(findTheme("Solarized Light")?.dark).toBe(false);
    expect(findTheme("Solarized Dark")?.dark).toBe(true);
    expect(findTheme("Light Pink")?.dark).toBe(false);
    expect(findTheme("Dark Pink")?.dark).toBe(true);
    expect(themeClass("Dark Pink")).toBe("theme-dark-pink");
    expect(findTheme("Dark Pink")?.css).toContain("html.theme-dark-pink {");
  });

  it.each(["Solarized Light", "Light Pink"])(
    "keeps %s's palette readable (4.5:1) in light and dark mode",
    (name) => {
      const v = themeVars(name);
      const light = [v["white"], v["neutral-50"]];
      const dark = [v["neutral-800"], v["neutral-900"]];
      const accents = Object.keys(v)
        .filter((k) => k.endsWith("-600") && !k.startsWith("neutral"))
        .map((k) => k.slice(0, -4))
        .filter((f) => !["slate", "gray", "zinc", "stone"].includes(f));
      expect(accents.length).toBeGreaterThan(0);
      for (const bg of light) {
        expect(contrast(v["neutral-500"], bg)).toBeGreaterThanOrEqual(4.5);
        for (const f of accents) {
          expect(contrast(v[`${f}-600`], bg), f).toBeGreaterThanOrEqual(4.5);
        }
      }
      for (const bg of dark) {
        expect(contrast(v["neutral-400"], bg)).toBeGreaterThanOrEqual(4.5);
        for (const f of accents) {
          expect(contrast(v[`${f}-400`], bg), f).toBeGreaterThanOrEqual(4.5);
        }
      }
    },
  );
});
