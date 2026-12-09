// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { execSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, "..");
const noticeFile = path.join(rootDir, "NOTICE");

/** The files git lists as edited, created or deleted. */
function getModifiedFiles() {
  try {
    let output = "";

    try {
      const unstaged = execSync("git diff --name-only", {
        cwd: rootDir,
        encoding: "utf8",
      }).trim();
      output += unstaged;

      const staged = execSync("git diff --cached --name-only", {
        cwd: rootDir,
        encoding: "utf8",
      }).trim();
      if (staged) {
        output += (output ? "\n" : "") + staged;
      }

      const untracked = execSync("git ls-files --others --exclude-standard", {
        cwd: rootDir,
        encoding: "utf8",
      }).trim();
      if (untracked) {
        output += (output ? "\n" : "") + untracked;
      }
    } catch (error) {
      console.error("Error executing git commands:", error.message);
      return [];
    }

    if (!output) {
      return [];
    }

    const files = [
      ...new Set(output.split("\n").filter((f) => f.trim() && f !== "NOTICE")),
    ];

    files.sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }),
    );

    return files;
  } catch (error) {
    console.error("Error getting modified files:", error.message);
    return [];
  }
}

/**
 * Appends new files to the NOTICE file without duplicates.
 */
async function appendToNotice() {
  try {
    const newFiles = getModifiedFiles();

    if (newFiles.length === 0) {
      console.log("No modified, added, or untracked files found.");
      return;
    }

    let noticeContent = "";
    try {
      // nosemgrep: .tools-configs.javascript_pathtraversal_rule-non-literal-fs-filename
      noticeContent = await fs.readFile(noticeFile, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }

    const lines = noticeContent.split("\n");
    const existingFiles = new Set();
    let headerEndIndex = 0;

    // Find where the header ends (look for blank line or the start of file list)
    for (let i = 0; i < lines.length; i++) {
      if (
        lines[i].includes("These files have been edited") ||
        lines[i].trim() === ""
      ) {
        headerEndIndex = i + 1;
        break;
      }
    }

    for (let i = headerEndIndex; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed) {
        existingFiles.add(trimmed);
      }
    }

    const filesToAdd = newFiles.filter((f) => !existingFiles.has(f));

    if (filesToAdd.length === 0) {
      console.log("All files already documented in NOTICE.");
      return;
    }

    let updatedContent = noticeContent.trimEnd();

    if (updatedContent.includes("These files have been edited")) {
      updatedContent += "\n";
    } else {
      updatedContent +=
        "\n\nThese files have been edited, deleted, or created by Matthew Allen:\n";
    }

    filesToAdd.forEach((file) => {
      updatedContent += file + "\n";
    });

    // Write back to file
    // nosemgrep: .tools-configs.javascript_pathtraversal_rule-non-literal-fs-filename
    await fs.writeFile(noticeFile, updatedContent);

    console.log(`Added ${filesToAdd.length} file(s) to NOTICE:`);
    filesToAdd.forEach((f) => console.log(`   - ${f}`));
  } catch (error) {
    console.error("Error appending to NOTICE:", error.message);
    process.exit(1);
  }
}

await appendToNotice();
