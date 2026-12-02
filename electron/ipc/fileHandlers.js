// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { app, ipcMain, BrowserWindow, dialog, shell } from "electron";
import fs from "node:fs/promises";
import path from "node:path";
import {
  allowChosenFile,
  isProjectFilePath,
  loadDirectorySettings,
  validateArbitraryPath,
  validateFilePath,
  writeFileAtomic,
} from "../utils.js";
import { getGitStatuses } from "./gitHandlers.js";
import { isCodeFilePath, offerJavaFile } from "./offeredJavaFiles.js";

/** Whether a folder is inside the paths folder: the saved one, or the default. */
async function isInsidePathsFolder(folder) {
  const { autoPathsDirectory } = await loadDirectorySettings();
  const roots = [
    autoPathsDirectory,
    path.join(app.getPath("documents"), "AutoPaths"),
  ].filter(Boolean);
  return roots.some((root) => {
    const relative = path.relative(root, folder);
    return (
      relative !== "" &&
      !relative.startsWith("..") &&
      !path.isAbsolute(relative)
    );
  });
}

export function registerFileHandlers() {
  ipcMain.handle("file:copy", async (event, srcPath, destPath) => {
    const resolvedSrc = validateFilePath(srcPath);
    const resolvedDest = validateFilePath(destPath);
    try {
      await fs.copyFile(resolvedSrc, resolvedDest);
      return true;
    } catch (error) {
      console.error("Error copying file:", error);
      throw error;
    }
  });

  ipcMain.handle("file:rename", async (event, oldPath, newPath) => {
    const resolvedOld = validateFilePath(oldPath);
    const resolvedNew = validateFilePath(newPath);
    try {
      const exists = await fs
        .access(resolvedNew)
        .then(() => true)
        .catch(() => false);
      if (exists) {
        throw new Error(`File "${path.basename(resolvedNew)}" already exists`);
      }
      await fs.rename(resolvedOld, resolvedNew);
      return { success: true, newPath: resolvedNew };
    } catch (error) {
      console.error("Error renaming file:", error);
      throw error;
    }
  });

  ipcMain.handle("file:list", async (event, directory) => {
    if (
      !directory ||
      typeof directory !== "string" ||
      directory.trim() === ""
    ) {
      return [];
    }
    let resolvedDir;
    try {
      resolvedDir = validateArbitraryPath(directory);
    } catch (e) {
      console.warn("file:list called with invalid directory:", e.message);
      return [];
    }
    try {
      await fs.access(resolvedDir);
    } catch (err) {
      console.warn(
        "Directory not accessible in file:list:",
        resolvedDir,
        err?.code,
      );
      return [];
    }

    try {
      const dirents = await fs.readdir(resolvedDir, { withFileTypes: true });
      const projectFilesAndDirs = dirents.filter(
        (dirent) =>
          dirent.isDirectory() ||
          isProjectFilePath(dirent.name) ||
          isCodeFilePath(dirent.name),
      );

      const gitStatuses = await getGitStatuses(resolvedDir);

      const fileDetails = await Promise.all(
        projectFilesAndDirs.map(async (dirent) => {
          const filePath = path.join(directory, dirent.name);
          // The page may follow a code file it was shown here.
          offerJavaFile(filePath);

          // One unreadable entry (a broken link, a file deleted mid-scan)
          // is left out; it must not hide the rest of the folder.
          try {
            const stats = await fs.stat(filePath);
            const resolvedPath = await fs.realpath(filePath);
            return {
              name: dirent.name,
              path: filePath,
              size: dirent.isDirectory() ? 0 : stats.size,
              modified: stats.mtime,
              gitStatus: gitStatuses[resolvedPath] || "clean",
              isDirectory: dirent.isDirectory(),
            };
          } catch (error) {
            console.warn("Skipping unreadable entry:", filePath, error?.code);
            return null;
          }
        }),
      );

      return fileDetails.filter(Boolean);
    } catch (error) {
      console.error("Error reading directory:", directory, error);
      return [];
    }
  });

  ipcMain.handle("file:read", async (event, filePath) => {
    const resolvedPath = validateFilePath(filePath);
    try {
      const content = await fs.readFile(resolvedPath, "utf-8");
      return content;
    } catch (error) {
      console.error("Error reading file:", error);
      throw error;
    }
  });

  ipcMain.handle("file:write", async (event, filePath, content) => {
    const resolvedPath = validateFilePath(filePath);
    try {
      await writeFileAtomic(resolvedPath, content, "utf-8");
      return true;
    } catch (error) {
      console.error("Error writing file:", error);
      throw error;
    }
  });

  ipcMain.handle("file:show-save-dialog", async (event, options) => {
    try {
      const win = BrowserWindow.fromWebContents(event.sender);
      const result = await dialog.showSaveDialog(win, options || {});
      if (result.canceled) return null;
      if (result.filePath) allowChosenFile(result.filePath);
      return result.filePath;
    } catch (error) {
      console.error("Error showing save dialog:", error);
      throw error;
    }
  });

  ipcMain.handle(
    "file:write-base64",
    async (event, filePath, base64Content) => {
      const resolvedPath = validateFilePath(filePath);
      try {
        const buffer = Buffer.from(base64Content, "base64");
        await writeFileAtomic(resolvedPath, buffer);
        return true;
      } catch (error) {
        console.error("Error writing base64 file:", error);
        throw error;
      }
    },
  );

  ipcMain.handle(
    "export:pp",
    async (event, { content, defaultName = "trajectory.pp" } = {}) => {
      try {
        const win = BrowserWindow.fromWebContents(event.sender);
        const options = {
          title: "Export .pp File (Legacy)",
          defaultPath: defaultName?.endsWith(".pp")
            ? defaultName
            : `${defaultName}.pp`,
          filters: [{ name: "Turtle Tracer Path", extensions: ["pp"] }],
        };
        const result = await dialog.showSaveDialog(win, options);
        if (result.canceled || !result.filePath) return null;
        allowChosenFile(result.filePath);
        const resolvedPath = validateArbitraryPath(result.filePath);
        await writeFileAtomic(resolvedPath, content, "utf-8");
        return result.filePath;
      } catch (error) {
        console.error("Error exporting legacy .pp file:", error);
        throw error;
      }
    },
  );

  ipcMain.handle("file:delete", async (event, filePath) => {
    const resolvedPath = validateArbitraryPath(filePath);
    try {
      const stats = await fs.stat(resolvedPath);
      if (stats.isDirectory()) {
        // Only folders inside the paths folder, which is all the app shows.
        if (!(await isInsidePathsFolder(resolvedPath))) {
          throw new Error("Invalid path: folder is outside the paths folder");
        }
        await fs.rm(resolvedPath, { recursive: true, force: true });
      } else {
        validateFilePath(resolvedPath);
        await fs.unlink(resolvedPath);
      }
      return true;
    } catch (error) {
      console.error("Error deleting file:", error);
      throw error;
    }
  });

  ipcMain.handle("file:reveal", (event, filePath) => {
    shell.showItemInFolder(validateArbitraryPath(filePath));
    return true;
  });

  ipcMain.handle("file:exists", async (event, filePath) => {
    let resolvedPath;
    try {
      resolvedPath = validateArbitraryPath(filePath);
    } catch {
      return false;
    }
    try {
      await fs.access(resolvedPath);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("file:resolve-path", (event, base, relative) => {
    if (!base || !relative) return relative;
    try {
      return path.resolve(path.dirname(base), relative);
    } catch (e) {
      console.error("Error resolving path:", base, relative, e);
      return relative;
    }
  });

  ipcMain.handle("file:make-relative-path", (event, base, target) => {
    if (!base || !target) return target;
    try {
      return path.relative(path.dirname(base), target);
    } catch (e) {
      console.error("Error making relative path:", base, target, e);
      return target;
    }
  });
}
