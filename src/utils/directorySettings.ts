// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { getElectronAPI } from "./platform";
import type { DirectorySettings } from "../types";

const DEFAULT_DIRECTORY_SETTINGS: DirectorySettings = {
  autoPathsDirectory: "",
};

async function getDirectorySettingsPath(): Promise<string> {
  const electronAPI = getElectronAPI();
  if (electronAPI?.getAppDataPath && !electronAPI.isVirtual) {
    const appDataPath = await electronAPI.getAppDataPath();
    return `${appDataPath}/directory-settings.json`;
  }
  return "";
}

export async function saveDirectorySettings(
  settings: DirectorySettings,
): Promise<void> {
  try {
    const electronAPI = getElectronAPI();

    if (!electronAPI || electronAPI.isVirtual) {
      localStorage.setItem(
        "turtle-tracer-directory-settings",
        JSON.stringify(settings),
      );
      return;
    }

    const settingsPath = await getDirectorySettingsPath();
    if (settingsPath) {
      await electronAPI.writeFile(
        settingsPath,
        JSON.stringify(settings, null, 2),
      );
    }
  } catch (error) {
    console.error("Error saving directory settings:", error);
  }
}

export function parseDirectorySettings(json: string): DirectorySettings {
  try {
    const parsed = JSON.parse(json);
    if (typeof parsed === "object" && parsed !== null) {
      return { ...DEFAULT_DIRECTORY_SETTINGS, ...parsed };
    }
  } catch (error) {
    console.error("Error parsing directory settings:", error);
  }
  return DEFAULT_DIRECTORY_SETTINGS;
}

export async function loadDirectorySettings(): Promise<DirectorySettings> {
  try {
    const electronAPI = getElectronAPI();

    if (!electronAPI || electronAPI.isVirtual) {
      const local = localStorage.getItem("turtle-tracer-directory-settings");
      if (local) {
        return parseDirectorySettings(local);
      }
      return DEFAULT_DIRECTORY_SETTINGS;
    }

    const settingsPath = await getDirectorySettingsPath();
    if (settingsPath) {
      const exists = await electronAPI.fileExists(settingsPath);
      if (exists) {
        const content = await electronAPI.readFile(settingsPath);
        return parseDirectorySettings(content);
      }
    }
  } catch (error) {
    console.error("Error loading directory settings:", error);
  }

  return DEFAULT_DIRECTORY_SETTINGS;
}

export async function getSavedAutoPathsDirectory(): Promise<string> {
  const settings = await loadDirectorySettings();
  return settings.autoPathsDirectory;
}

export async function saveAutoPathsDirectory(directory: string): Promise<void> {
  const settings = await loadDirectorySettings();
  settings.autoPathsDirectory = directory;
  await saveDirectorySettings(settings);
}
