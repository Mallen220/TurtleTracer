// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, expect, it } from "vitest";
import { classLine } from "./classLine";

describe("classLine", () => {
  it("skips the banner and imports", () => {
    const code = [
      " * a class of its own",
      "import a.class;",
      "public class A {",
    ];
    expect(classLine(code)).toBe(2);
    expect(classLine(["(1, 2, 3)"])).toBe(-1);
  });
});
