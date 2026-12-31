// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import type { Point, Line, Shape, SequenceItem, Settings } from "../types";
import { writable } from "svelte/store";
import { makeId } from "./nameGenerator";

export type AppState = {
  startPoint: Point;
  lines: Line[];
  shapes: Shape[];
  sequence: SequenceItem[];
};

/** Settings a step changed on purpose, so undo and redo can change them back. */
export type SettingsChange = {
  before: Partial<Settings>;
  after: Partial<Settings>;
};

/** A state to go back to, with any settings that have to change with it. */
export type RestoredState = AppState & { settings?: Partial<Settings> };

export function settingsChange(
  current: Settings,
  patch: Partial<Settings>,
): SettingsChange {
  const keys = Object.keys(patch) as (keyof Settings)[];
  return {
    before: Object.fromEntries(keys.map((key) => [key, current[key]])),
    after: patch,
  };
}

type HistoryItem = {
  id: string;
  state: AppState;
  description: string;
  timestamp: number;
  settings?: SettingsChange;
};

type HistoryStoreItem = {
  item: HistoryItem;
  future: boolean;
};

export function createHistory(maxSize = 200) {
  // The last item of undoStack is the state the app is currently showing.
  const undoStack: HistoryItem[] = [];
  let redoStack: HistoryItem[] = [];
  let lastHash = "";
  // Settings to hand back with the state being moved to.
  let pending: Partial<Settings> = {};

  const canUndoStore = writable(false);
  const canRedoStore = writable(false);
  const undoDescriptionStore = writable<string | null>(null);
  const redoDescriptionStore = writable<string | null>(null);
  // Newest first: future (redo) entries, then the current and past entries.
  const historyStore = writable<HistoryStoreItem[]>([]);

  function canUndo() {
    // The oldest entry is the initial state, which can't be undone.
    return undoStack.length > 1;
  }

  function canRedo() {
    return redoStack.length > 0;
  }

  function updateStores() {
    canUndoStore.set(canUndo());
    canRedoStore.set(canRedo());
    undoDescriptionStore.set(
      canUndo() ? (undoStack.at(-1)?.description ?? null) : null,
    );
    redoDescriptionStore.set(redoStack.at(-1)?.description ?? null);

    historyStore.set([
      ...redoStack.map((item) => ({ item, future: true })),
      ...undoStack.toReversed().map((item) => ({ item, future: false })),
    ]);
  }

  // JSON is stable enough for detecting whether anything changed.
  function hash(state: AppState): string {
    return JSON.stringify(state);
  }

  function record(
    state: AppState,
    description: string = "Change",
    settings?: SettingsChange,
  ) {
    const snapshot = structuredClone(state);
    const currentHash = hash(snapshot);
    if (currentHash === lastHash && !settings) return;

    undoStack.push({
      id: makeId(),
      state: snapshot,
      description,
      timestamp: Date.now(),
      settings: structuredClone(settings),
    });
    lastHash = currentHash;
    if (undoStack.length > maxSize) {
      undoStack.shift();
    }
    redoStack = [];
    updateStores();
  }

  function stepBack() {
    const item = undoStack.pop()!;
    Object.assign(pending, item.settings?.before);
    redoStack.push(item);
  }

  function stepForward() {
    const item = redoStack.pop()!;
    Object.assign(pending, item.settings?.after);
    undoStack.push(item);
  }

  // Call after moving through the stacks; returns the new current state.
  function settle(): RestoredState | null {
    const current = undoStack.at(-1);
    lastHash = current ? hash(current.state) : "";
    updateStores();
    const settings = Object.keys(pending).length
      ? structuredClone(pending)
      : undefined;
    pending = {};
    return current ? { ...structuredClone(current.state), settings } : null;
  }

  function undo(): RestoredState | null {
    if (!canUndo()) return null;
    stepBack();
    return settle();
  }

  function redo(): RestoredState | null {
    if (!canRedo()) return null;
    stepForward();
    return settle();
  }

  function peek(): AppState | null {
    const current = undoStack.at(-1);
    return current ? structuredClone(current.state) : null;
  }

  /** Jumps directly to the history entry with the given id. */
  function restore(id: string): RestoredState | null {
    const isCurrent = () => undoStack.at(-1)?.id === id;

    if (undoStack.some((item) => item.id === id)) {
      while (!isCurrent()) stepBack();
      return settle();
    }
    if (redoStack.some((item) => item.id === id)) {
      while (!isCurrent()) stepForward();
      return settle();
    }
    return null;
  }

  /** Forgets everything, for when a different project is opened. */
  function clear() {
    undoStack.length = 0;
    redoStack = [];
    lastHash = "";
    updateStores();
  }

  return {
    clear,
    record,
    undo,
    redo,
    canUndo,
    canRedo,
    peek,
    canUndoStore,
    canRedoStore,
    undoDescriptionStore,
    redoDescriptionStore,
    historyStore,
    restore,
  };
}
