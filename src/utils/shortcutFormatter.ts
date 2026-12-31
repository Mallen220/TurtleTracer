// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import type { Settings } from "../types";
import { isMac, platform } from "./platform";

export function formatShortcut(
  shortcut: string,
  isMacFlag: boolean = platform() === "darwin" || isMac,
): string {
  if (!shortcut) return "";

  const parts = shortcut.split("+");

  const formattedParts = parts.map((part) => {
    const p = part.toLowerCase();

    if (isMacFlag) {
      if (p === "cmd") return "⌘";
      if (p === "shift") return "⇧";
      if (p === "alt") return "⌥";
      if (p === "ctrl") return "⌃";
    } else {
      if (p === "cmd") return "Ctrl";
      if (p === "shift") return "Shift";
      if (p === "alt") return "Alt";
      if (p === "ctrl") return "Ctrl";
    }

    if (p.length === 1) return p.toUpperCase();
    // Special keys like 'space', 'enter', 'up' -> Capitalize
    return p.charAt(0).toUpperCase() + p.slice(1);
  });

  if (isMacFlag) {
    // macOS menus write shortcuts with no separator: ⇧⌘S.
    return formattedParts.join("");
  } else {
    return formattedParts.join("+");
  }
}

/**
 * The alternatives in a binding ("cmd+s, ctrl+s") that apply to this computer.
 * The comma is also a key ("cmd+,"), so it can't simply be split on.
 */
export function bindingsForPlatform(
  binding: string,
  isMacFlag: boolean = isMac,
): string[] {
  const all = binding
    .replaceAll("+,", "+comma")
    .split(/[,\s]+/)
    .filter(Boolean)
    .map((key) => key.replace("+comma", "+,"));
  const mine = all.filter((key) =>
    isMacFlag ? !key.startsWith("ctrl+") : !key.includes("cmd+"),
  );
  return mine.length ? mine : all;
}

export function getShortcutFromSettings(
  settings: Settings | undefined,
  actionId: string,
): string {
  if (!settings?.keyBindings) return "";

  const binding = settings.keyBindings.find((b) => b.id === actionId);
  if (!binding) return "";

  const key = bindingsForPlatform(binding.key)[0];

  if (!key) return "";

  return ` (${formatShortcut(key, isMac)})`;
}
