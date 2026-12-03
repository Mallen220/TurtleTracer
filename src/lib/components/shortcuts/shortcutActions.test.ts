// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  buildActionHandlers,
  type ShortcutActionContext,
} from "./shortcutActions";
import { DEFAULT_KEY_BINDINGS } from "../../../config/keybindings";
import { settingsStore } from "../../projectStore";
import { get } from "svelte/store";

describe("shortcutActions", () => {
  let mockCtx: ShortcutActionContext;
  let activeTab: "path" | "field" | "table" | "code" = "path";
  let isPaletteOpen = false;

  beforeEach(() => {
    activeTab = "path";
    isPaletteOpen = false;
    mockCtx = {
      saveProject: vi.fn(),
      resetProject: vi.fn(),
      saveFileAs: vi.fn(),
      exportGif: vi.fn(),
      exportImage: vi.fn(),
      undoAction: vi.fn(),
      redoAction: vi.fn(),
      play: vi.fn(),
      pause: vi.fn(),
      resetAnimation: vi.fn(),
      stepForward: vi.fn(),
      stepBackward: vi.fn(),
      splitPath: vi.fn(),
      recordChange: vi.fn(),
      controlTabRef: {
        openAndStartOptimization: vi.fn(),
        stopOptimization: vi.fn(),
        applyOptimization: vi.fn(),
        discardOptimization: vi.fn(),
        retryOptimization: vi.fn(),
        copyCode: vi.fn(),
        copyTable: vi.fn(),
        downloadJava: vi.fn(),
      } as unknown as ShortcutActionContext["controlTabRef"],
      getActiveControlTab: () => activeTab,
      setActiveControlTab: (t) => {
        activeTab = t;
      },
      toggleStats: vi.fn(),
      toggleSidebar: vi.fn(),
      toggleControlTab: vi.fn(),
      fieldRenderer: null,
      openWhatsNew: vi.fn(),
      toggleCommandPalette: vi.fn(() => {
        isPaletteOpen = !isPaletteOpen;
      }),
      closeCommandPalette: vi.fn(() => {
        isPaletteOpen = false;
      }),
      isCommandPaletteOpen: () => isPaletteOpen,
      openFileInput: vi.fn(),
      fetchFiles: vi.fn(),
      isPlaying: () => false,
    };
  });

  it("has a handler for every default key binding", () => {
    const handlers = buildActionHandlers(mockCtx);
    const missing = DEFAULT_KEY_BINDINGS.map((b) => b.action).filter(
      (action) => typeof handlers[action] !== "function",
    );
    expect(missing).toEqual([]);
  });

  it("builds a full set of action handlers", () => {
    const handlers = buildActionHandlers(mockCtx);
    expect(handlers).toBeDefined();
    expect(typeof handlers.saveProject).toBe("function");
    expect(typeof handlers.togglePlay).toBe("function");
    expect(typeof handlers.undo).toBe("function");
    expect(typeof handlers.redo).toBe("function");
  });

  it("triggers context callbacks when actions are invoked", () => {
    const handlers = buildActionHandlers(mockCtx);
    handlers.saveProject();
    expect(mockCtx.saveProject).toHaveBeenCalled();

    handlers.undo();
    expect(mockCtx.undoAction).toHaveBeenCalled();

    handlers.redo();
    expect(mockCtx.redoAction).toHaveBeenCalled();

    handlers.togglePlay();
    expect(mockCtx.play).toHaveBeenCalled();
  });

  it("cycles control tabs correctly", () => {
    const handlers = buildActionHandlers(mockCtx);
    expect(mockCtx.getActiveControlTab()).toBe("path");
    handlers.cycleTabNext();
    expect(mockCtx.getActiveControlTab()).toBe("field");
    handlers.cycleTabNext();
    expect(mockCtx.getActiveControlTab()).toBe("table");
    handlers.cycleTabNext();
    expect(mockCtx.getActiveControlTab()).toBe("code");
    handlers.cycleTabNext();
    expect(mockCtx.getActiveControlTab()).toBe("path");
  });

  it("handles command palette toggle and close", () => {
    const handlers = buildActionHandlers(mockCtx);
    handlers.toggleCommandPalette();
    expect(mockCtx.toggleCommandPalette).toHaveBeenCalled();
    expect(mockCtx.isCommandPaletteOpen()).toBe(true);

    handlers.deselectAll();
    expect(mockCtx.closeCommandPalette).toHaveBeenCalled();
    expect(mockCtx.isCommandPaletteOpen()).toBe(false);
  });

  it("cycles every theme, keeps the family for light/dark, and sets any theme", () => {
    const handlers = buildActionHandlers(mockCtx);
    const theme = () => get(settingsStore).theme;
    const seen = [];
    handlers["setTheme:auto"]!();
    for (let i = 0; i < 7; i++) {
      handlers.cycleTheme!();
      seen.push(theme());
    }
    expect(seen).toEqual([
      "light",
      "dark",
      "Solarized Light",
      "Solarized Dark",
      "Light Pink",
      "Dark Pink",
      "auto",
    ]);

    handlers["setTheme:Solarized Light"]!();
    handlers.setThemeDark!();
    expect(theme()).toBe("Solarized Dark");
    handlers.setThemeLight!();
    expect(theme()).toBe("Solarized Light");
    handlers["setTheme:Dark Pink"]!();
    handlers.setThemeLight!();
    expect(theme()).toBe("Light Pink");
    handlers["setTheme:auto"]!();
    handlers.setThemeDark!();
    expect(theme()).toBe("dark");
  });
});
