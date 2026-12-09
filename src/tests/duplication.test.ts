// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/** Runs the duplication report and checks it was written. Clones don't fail the test. */
describe("Code Duplication Check", () => {
  it("identifies and reports code clones", () => {
    const rootDir = process.cwd();
    const scriptPath = path.join(rootDir, "scripts/duplication-report.js");
    const reportPath = path.join(rootDir, "DuplicationReport.txt");

    // stdio: inherit puts the report in the test log.
    try {
      execSync(`node ${scriptPath}`, { stdio: "inherit" });
    } catch {
      // jscpd exits with 1 when it finds clones; the report is still written.
    }

    expect(fs.existsSync(reportPath)).toBe(true);

    const reportContent = fs.readFileSync(reportPath, "utf-8");
    expect(reportContent).toContain("Duplication");
  });
});
