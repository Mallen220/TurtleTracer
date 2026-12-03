// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { findTheme, isKnownTheme, themeClass } from "./builtInThemes";

describe("built-in themes", () => {
  it("knows the base and built-in themes", () => {
    expect(isKnownTheme("auto")).toBe(true);
    expect(isKnownTheme("Solarized Dark")).toBe(true);
    expect(isKnownTheme("Ocean")).toBe(false);
    expect(findTheme("Pink")?.css).toContain("#ec4899");
  });

  it("scopes each theme's CSS to its own class", () => {
    expect(themeClass("Solarized Light")).toBe("theme-solarized-light");
    expect(findTheme("Solarized Light")?.css).toContain(
      "html.theme-solarized-light",
    );
  });
});
