// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import {
  updateLinkedWaypoints,
  handleWaypointRename,
  updateLinkedWaits,
  handleWaitRename,
  isLineLinked,
  otherNames,
  otherStepNames,
  linkedStepNote,
  renameStep,
  linkedPathLabels,
  isWaitLinked,
  updateLinkedRotations,
  handleRotateRename,
  isRotateLinked,
  updateLinkedItems,
} from "../utils/pointLinking";
import type {
  Line,
  SequenceItem,
  SequenceWaitItem,
  SequenceRotateItem,
} from "../types";
import { registerCoreUI } from "../lib/coreRegistrations";
import { waitKind, rotateKind } from "./testUtils";

// Ensure core actions are available for helper kinds
registerCoreUI();

// Helper to create a dummy line
const createLine = (id: string, name: string, x: number, y: number): Line => ({
  id,
  name,
  color: "black",
  endPoint: { heading: "tangential", x, y, reverse: false },
  controlPoints: [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ],
});

// Helper to create a dummy wait item
const createWait = (
  id: string,
  name: string,
  durationMs: number,
): SequenceWaitItem => ({
  kind: waitKind(),
  id,
  name,
  durationMs,
});

// Helper to create a dummy rotate item
const createRotate = (
  id: string,
  name: string,
  degrees: number,
): SequenceRotateItem => ({
  kind: rotateKind(),
  id,
  name,
  degrees,
});

describe("Point Linking Utils", () => {
  describe("Waypoints", () => {
    it("updateLinkedWaypoints should sync positions for same-named lines", () => {
      const lines = [
        createLine("1", "Point A", 10, 10),
        createLine("2", "Point A", 20, 20), // Should be synced to "1" if "1" changes
        createLine("3", "Point B", 30, 30),
      ];

      // Simulate Line 1 moving to 50,50
      lines[0].endPoint.x = 50;
      lines[0].endPoint.y = 50;

      const result = updateLinkedWaypoints(lines, "1");

      expect(result[1].endPoint.x).toBe(50);
      expect(result[1].endPoint.y).toBe(50);
      expect(result[2].endPoint.x).toBe(30); // Unchanged
    });

    it("updateLinkedWaypoints should do nothing if name is empty", () => {
      const lines = [createLine("1", "", 10, 10), createLine("2", "", 20, 20)];
      lines[0].endPoint.x = 50;

      const result = updateLinkedWaypoints(lines, "1");
      expect(result[1].endPoint.x).toBe(20);
    });

    it("handleWaypointRename should adopt position of existing group", () => {
      const lines = [
        createLine("1", "Old Name", 10, 10),
        createLine("2", "New Group", 50, 50),
      ];

      const result = handleWaypointRename(lines, "1", "New Group");

      expect(result[0].name).toBe("New Group");
      expect(result[0].endPoint.x).toBe(50);
      expect(result[0].endPoint.y).toBe(50);
    });

    it("handleWaypointRename should just rename if unique", () => {
      const lines = [createLine("1", "Old Name", 10, 10)];
      const result = handleWaypointRename(lines, "1", "Unique Name");
      expect(result[0].name).toBe("Unique Name");
      expect(result[0].endPoint.x).toBe(10);
    });

    it("isLineLinked returns true only if another line shares the name", () => {
      const lines = [
        createLine("1", "Shared", 0, 0),
        createLine("2", "Shared", 0, 0),
        createLine("3", "Unique", 0, 0),
      ];
      expect(isLineLinked(lines, "1")).toBe(true);
      expect(isLineLinked(lines, "3")).toBe(false);
    });
  });

  describe("Waits", () => {
    it("updateLinkedWaits should sync durations", () => {
      const sequence: SequenceItem[] = [
        createWait("1", "Wait A", 1000),
        createWait("2", "Wait A", 2000), // Should sync to 1
        createWait("3", "Wait B", 3000),
      ];

      // Simulate Wait 1 changing to 5000
      (sequence[0] as SequenceWaitItem).durationMs = 5000;

      const result = updateLinkedWaits(sequence, "1");
      expect((result[1] as SequenceWaitItem).durationMs).toBe(5000);
      expect((result[2] as SequenceWaitItem).durationMs).toBe(3000);
    });

    it("handleWaitRename should adopt duration of existing group", () => {
      const sequence: SequenceItem[] = [
        createWait("1", "Old", 1000),
        createWait("2", "New Group", 5000),
      ];

      const result = handleWaitRename(sequence, "1", "New Group");
      expect((result[0] as SequenceWaitItem).name).toBe("New Group");
      expect((result[0] as SequenceWaitItem).durationMs).toBe(5000);
    });

    it("isWaitLinked returns true only if another wait shares the name", () => {
      const sequence: SequenceItem[] = [
        createWait("1", "Shared", 100),
        createWait("2", "Shared", 100),
        createWait("3", "Unique", 100),
      ];
      expect(isWaitLinked(sequence, "1")).toBe(true);
      expect(isWaitLinked(sequence, "3")).toBe(false);
    });
  });

  describe("Rotates", () => {
    it("updateLinkedRotations should sync degrees", () => {
      const sequence: SequenceItem[] = [
        createRotate("1", "Rot A", 90),
        createRotate("2", "Rot A", 180), // Should sync to 1
        createRotate("3", "Rot B", 45),
      ];

      // Simulate Rot 1 changing to 270
      (sequence[0] as SequenceRotateItem).degrees = 270;

      const result = updateLinkedRotations(sequence, "1");
      expect((result[1] as SequenceRotateItem).degrees).toBe(270);
      expect((result[2] as SequenceRotateItem).degrees).toBe(45);
    });

    it("handleRotateRename should adopt degrees of existing group", () => {
      const sequence: SequenceItem[] = [
        createRotate("1", "Old", 90),
        createRotate("2", "New Group", 180),
      ];

      const result = handleRotateRename(sequence, "1", "New Group");
      expect((result[0] as SequenceRotateItem).name).toBe("New Group");
      expect((result[0] as SequenceRotateItem).degrees).toBe(180);
    });

    it("isRotateLinked returns true only if another rotate shares the name", () => {
      const sequence: SequenceItem[] = [
        createRotate("1", "Shared", 90),
        createRotate("2", "Shared", 90),
        createRotate("3", "Unique", 90),
      ];
      expect(isRotateLinked(sequence, "1")).toBe(true);
      expect(isRotateLinked(sequence, "3")).toBe(false);
    });
  });
});

describe("updateLinkedItems", () => {
  const wait = (id: string, name: string, durationMs: number) =>
    ({ kind: waitKind(), id, name, durationMs }) as SequenceItem;
  const turn = (id: string, name: string, degrees: number) =>
    ({ kind: rotateKind(), id, name, degrees }) as SequenceItem;

  it("brings waits that share the changed wait's name into line with it", () => {
    const sequence = [wait("a", "Grab", 500), wait("b", "Grab", 100)];
    const result = updateLinkedItems(sequence, sequence[0]);
    expect((result[1] as SequenceWaitItem).durationMs).toBe(500);
  });

  it("does the same for turns", () => {
    const sequence = [turn("a", "Face", 90), turn("b", "Face", 10)];
    const result = updateLinkedItems(sequence, sequence[0]);
    expect((result[1] as SequenceRotateItem).degrees).toBe(90);
  });

  it("leaves everything alone for other kinds of step", () => {
    const sequence = [wait("a", "Grab", 500), wait("b", "Grab", 100)];
    const path = { kind: "path", lineId: "x" } as SequenceItem;
    expect(updateLinkedItems(sequence, path)).toBe(sequence);
  });

  it("only changes steps of the same kind", () => {
    const sequence = [wait("a", "Same", 500), turn("b", "Same", 45)];
    const result = updateLinkedItems(sequence, sequence[0]);
    expect((result[1] as SequenceRotateItem).degrees).toBe(45);
  });
});

describe("otherNames / linkedPathLabels", () => {
  const lines = [
    createLine("a", "Shoot", 0, 0),
    createLine("b", "Park", 1, 1),
    createLine("c", "", 2, 2),
    createLine("d", "Park", 3, 3),
  ];

  it("lists each other name once, without empty names or its own", () => {
    expect(otherNames(lines, "Shoot")).toEqual(["Park"]);
    expect(otherNames(lines, "")).toEqual(["Shoot", "Park"]);
  });

  it("names the other paths that share a name", () => {
    expect(linkedPathLabels(lines, 1)).toBe("Path 4");
    expect(linkedPathLabels(lines, 0)).toBe("");
  });

  it("links nothing for an unnamed path", () => {
    expect(linkedPathLabels([...lines, createLine("e", "", 4, 4)], 2)).toBe("");
  });
});

describe("waits and turns", () => {
  const w = (id: string, name: string, durationMs: number) =>
    ({ kind: "wait", id, name, durationMs }) as SequenceWaitItem;
  const r = (id: string, name: string, degrees: number) =>
    ({ kind: "rotate", id, name, degrees }) as SequenceRotateItem;
  const seq: SequenceItem[] = [
    w("w1", "Pause", 500),
    w("w2", "", 1000),
    r("r1", "Face goal", 45),
    r("r2", "Pause", 90),
  ];

  it("suggests only names of the same kind", () => {
    expect(otherStepNames(seq, "wait", "")).toEqual(["Pause"]);
    expect(otherStepNames(seq, "wait", "Pause")).toEqual([]);
    expect(otherStepNames(seq, "rotate", "")).toEqual(["Face goal", "Pause"]);
  });

  it("explains a link only for items that share a name with their own kind", () => {
    expect(linkedStepNote(seq, seq[0])).toBe(""); // a turn also says "Pause"
    const joined = renameStep(seq, seq[1], "Pause");
    expect(linkedStepNote(joined, joined[1])).toMatch(/share their duration/);
    expect(linkedStepNote(joined, joined[3])).toBe("");
  });

  it("renaming takes the group's value rather than overwriting it", () => {
    const joined = renameStep(seq, seq[1], "Pause") as SequenceWaitItem[];
    expect([joined[0].durationMs, joined[1].durationMs]).toEqual([500, 500]);
    const turned = renameStep(seq, r("r3", "", 10), "Face goal");
    expect(turned).toBe(seq); // not in the sequence: nothing changes
  });
});
