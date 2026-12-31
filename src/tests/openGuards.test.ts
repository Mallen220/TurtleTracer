// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { afterEach, describe, expect, it, vi } from "vitest";
import { isUnsaved } from "../stores";
import { confirmLeaving, setUnsavedPrompt } from "../utils/fileHandlers";
import { createHistory } from "../utils/history";

afterEach(() => {
  setUnsavedPrompt(async () => true);
  isUnsaved.set(false);
});

describe("leaving the open project", () => {
  it("only asks when there is something to lose", async () => {
    const ask = vi.fn().mockResolvedValue(false);
    setUnsavedPrompt(ask);
    expect(await confirmLeaving()).toBe(true);
    expect(ask).not.toHaveBeenCalled();

    isUnsaved.set(true);
    expect(await confirmLeaving()).toBe(false);
  });

  it("can't undo into the project that was open before", () => {
    const history = createHistory();
    const state = (x: number) => ({ startPoint: { x } }) as any;
    history.record(state(1));
    history.record(state(2));
    history.clear();
    history.record(state(3));
    expect(history.undo()).toBeNull();
  });
});
