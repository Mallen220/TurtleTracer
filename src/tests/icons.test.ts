// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/svelte";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as Icons from "../lib/components/icons";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, "..");

describe("Icon System Integration", () => {
  // Pre-scan the codebase for icon usages to make tests faster
  const allSrcFiles: string[] = [];
  function walk(dir: string) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isDirectory()) {
        if (
          file !== "icons" &&
          file !== "node_modules" &&
          file !== ".git" &&
          file !== "tests"
        ) {
          walk(fullPath);
        }
      } else if (
        file.endsWith(".svelte") ||
        file.endsWith(".ts") ||
        file.endsWith(".js")
      ) {
        allSrcFiles.push(fullPath);
      }
    }
  }
  walk(srcDir);

  const codebaseContent = allSrcFiles
    .map((f) => fs.readFileSync(f, "utf-8"))
    .join("\n");

  Object.entries(Icons as Record<string, any>).forEach(([name, Icon]) => {
    describe(`Icon: ${name}`, () => {
      it("should render with something to show", () => {
        const { container } = render(Icon, { className: "probe" });
        // an icon the release doesn't have renders as an empty box
        const icon = container.querySelector(".probe");
        // DotIcon is a text bullet, the rest are drawings
        expect(
          icon?.childElementCount || icon?.textContent?.trim(),
        ).toBeTruthy();
      });

      // Unused since plugins were removed, but kept on purpose.
      it.skipIf(name === "PuzzleIcon")("should be used in the codebase", () => {
        expect(
          new RegExp(`\\b${name}\\b`).test(codebaseContent),
          `Icon ${name} appears to be unused in the application`,
        ).toBe(true);
      });
    });
  });
});
