// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { importJavaProject } from "../utils/javaImporter";

describe("javaImporter error path", () => {
  it("throws on Java it cannot parse, so the import reports a failure", () => {
    expect(() =>
      importJavaProject(`
        public class InvalidClass {
          this is not valid java
      `),
    ).toThrow();
  });
});
