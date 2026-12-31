// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { highlightAndSplit, highlightPoints } from "./htmlHighlighter";

describe("highlightAndSplit", () => {
  it("should handle simple single line code", () => {
    const code = "int a = 5;";
    const lines = highlightAndSplit(code, "java");
    expect(lines.length).toBe(1);
    expect(lines[0]).toContain("int");
    expect(lines[0]).toContain("5");
  });

  it("should handle multiple lines without spanning tags", () => {
    const code = "int a = 5;\nint b = 6;";
    const lines = highlightAndSplit(code, "java");
    expect(lines.length).toBe(2);
    // hljs splits 'int a' into type and variable spans
    expect(lines[0]).toContain("int");
    expect(lines[0]).toContain("a");
    expect(lines[1]).toContain("int");
    expect(lines[1]).toContain("b");
  });

  it("should handle multiline comments by closing and reopening spans", () => {
    const code = "/* Start\nEnd */";
    const lines = highlightAndSplit(code, "java");
    expect(lines.length).toBe(2);
    // Line 1 should have the comment start and be closed
    expect(lines[0]).toContain('<span class="hljs-comment">/* Start</span>');
    // Line 2 should have the comment end and be opened
    expect(lines[1]).toContain('<span class="hljs-comment">End */</span>');
  });

  it("should handle empty lines correctly", () => {
    const code = "line1\n\nline3";
    const lines = highlightAndSplit(code, "java");
    expect(lines.length).toBe(3);
    expect(lines[1]).toBe(""); // Or just empty tags if context persists, but here no context
  });

  it("should handle nested spans if any (though hljs is mostly flat)", () => {});

  it("should handle empty input", () => {
    const lines = highlightAndSplit("");
    expect(lines).toEqual([]);
  });
});

describe("highlightPoints", () => {
  it("colours numbers by column and leaves the brackets alone", () => {
    const lines = highlightPoints("[\n  (1.0, -2.5, 0.0),\n  (3, 4, 5),\n]");
    expect(lines[0]).toBe("[");
    expect(lines[3]).toBe("]");
    const classes = (i: number) =>
      [...lines[i].matchAll(/class="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(classes(1)).size).toBe(3);
    expect(classes(2)).toEqual(classes(1));
    expect(lines[1]).toContain(">-2.5<");
  });

  it("escapes HTML in lines from other formats", () => {
    expect(highlightPoints("List<Path> a & b")[0]).toBe(
      "List&lt;Path&gt; a &amp; b",
    );
  });
});
