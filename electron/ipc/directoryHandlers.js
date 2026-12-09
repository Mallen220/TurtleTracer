// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { app, ipcMain, BrowserWindow, dialog } from "electron";
import fs from "node:fs/promises";
import path from "node:path";
import {
  loadDirectorySettings,
  saveDirectorySettings,
  validateArbitraryPath,
} from "../utils.js";

export function registerDirectoryHandlers() {
  ipcMain.handle("file:get-directory", async () => {
    const settings = await loadDirectorySettings();
    if (
      settings.autoPathsDirectory &&
      settings.autoPathsDirectory.trim() !== ""
    ) {
      try {
        await fs.access(settings.autoPathsDirectory);
        return settings.autoPathsDirectory;
      } catch {
        console.log(
          "Saved directory no longer accessible, falling back to default",
        );
      }
    }
    const defaultDir = path.join(app.getPath("documents"), "AutoPaths");
    try {
      await fs.access(defaultDir);
      return defaultDir;
    } catch {
      return null;
    }
  });

  ipcMain.handle("file:set-directory", async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(win, {
      properties: ["openDirectory"],
      title: "Select AutoPaths Directory",
    });

    if (!result.canceled && result.filePaths.length > 0) {
      const selectedDir = result.filePaths[0];
      const settings = await loadDirectorySettings();
      settings.autoPathsDirectory = selectedDir;
      await saveDirectorySettings(settings);
      return selectedDir;
    }
    return null;
  });

  ipcMain.handle("file:select-directory", async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(win, {
      properties: ["openDirectory"],
      title: "Select Directory",
    });

    if (!result.canceled && result.filePaths.length > 0) {
      return result.filePaths[0];
    }
    return null;
  });

  ipcMain.handle("directory:get-saved-directory", async () => {
    const settings = await loadDirectorySettings();
    return settings.autoPathsDirectory || "";
  });

  ipcMain.handle("file:create-directory", async (event, dirPath) => {
    if (!dirPath || typeof dirPath !== "string" || dirPath.trim() === "") {
      throw new Error("Invalid directory path");
    }
    const resolvedPath = validateArbitraryPath(dirPath);
    try {
      await fs.mkdir(resolvedPath, { recursive: true });
      return true;
    } catch (error) {
      console.error("Error creating directory:", error);
      throw error;
    }
  });
}
