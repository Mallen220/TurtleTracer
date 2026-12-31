// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
/** The line a generated file's class starts on, or -1. Banner and imports come before it. */
export function classLine(lines: string[]): number {
  return lines.findIndex((line) =>
    /^\s*((public|final|abstract|open)\s+)*(class|object)\s/.test(line),
  );
}
