// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { createHistory, settingsChange } from "../utils/history";
import { listIssues } from "../utils/validation";
import { getUniqueEventMarkerNames } from "../lib/exporters/eventMarkerUtils";

const state = (x: number) =>
  ({ startPoint: { x, y: 0 }, lines: [], shapes: [], sequence: [] }) as any;

describe("undo and settings", () => {
  it("leaves settings alone for a path edit", () => {
    const history = createHistory();
    history.record(state(1));
    history.record(state(2));
    expect(history.undo()?.settings).toBeUndefined();
    expect(history.redo()?.settings).toBeUndefined();
  });

  it("undoes and redoes a deliberate settings step, also across a jump", () => {
    const history = createHistory();
    history.record(state(1), "Load");
    const change = settingsChange({ rWidth: 12 } as any, { rWidth: 16 });
    history.record(state(1), "Calibrate", change);
    history.record(state(2), "Move");
    expect(history.undo()?.settings).toBeUndefined();
    expect(history.undo()?.settings).toEqual({ rWidth: 12 });
    expect(history.redo()?.settings).toEqual({ rWidth: 16 });

    const oldest = () => {
      let id = "";
      history.historyStore.subscribe((all) => (id = all.at(-1)!.item.id))();
      return id;
    };
    expect(history.restore(oldest())?.settings).toEqual({ rWidth: 12 });
  });
});

describe("unnamed event markers", () => {
  const lines = [
    { name: "Score", eventMarkers: [{ name: " " }, { name: "Intake" }] },
  ] as any;

  it("are reported and not exported", () => {
    expect(listIssues([], lines, [])).toEqual([
      { text: "Score has an event marker with no name", index: 0 },
    ]);
    expect(getUniqueEventMarkerNames(lines)).toEqual(["Intake"]);
  });
});
