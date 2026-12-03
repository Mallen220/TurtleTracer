// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { PathOptimizer } from "../utils/pathOptimizer";
import { calculateSmartSnapAndBounds } from "../lib/components/renderer/FieldDragHandler";
import { DEFAULT_SETTINGS } from "../config/defaults";
import type { Line, Point, Settings } from "../types";

// An endpoint dragged to the field limit must not raise a boundary warning,
// whatever its heading: the drag clamp and the validator pad the robot alike.
describe("drag clamp vs boundary validation", () => {
  const settings = {
    ...DEFAULT_SETTINGS,
    rLength: 20,
    rWidth: 12,
    safetyMargin: 2,
    restrictDraggingToField: true,
  } as Settings;
  const start: Point = { x: 72, y: 72, heading: "constant", degrees: 0 };
  const headings: Array<(x: number, y: number) => Point> = [
    (x, y) => ({ x, y, heading: "constant", degrees: 0 }),
    (x, y) => ({ x, y, heading: "constant", degrees: 37 }),
    (x, y) => ({ x, y, heading: "tangential" }),
    (x, y) => ({ x, y, heading: "linear", startDeg: 0, endDeg: 90 }),
  ];
  const mk = (endPoint: Point): Line[] => [
    { id: "a", name: "a", color: "#fff", controlPoints: [], endPoint },
  ];

  for (const [i, heading] of headings.entries()) {
    for (const [rx, ry] of [
      [0, 0],
      [144, 144],
      [0, 144],
      [144, 0],
      [0, 72],
      [72, 0],
    ]) {
      it(`heading kind ${i} dragged to ${rx},${ry}`, () => {
        const { inchX, inchY } = calculateSmartSnapAndBounds({
          id: "point-1-0",
          rawInchX: rx,
          rawInchY: ry,
          snapToGrid: false,
          gridSize: 0,
          smartSnappingEnabled: false,
          isAltKey: false,
          startPoint: start,
          lines: mk(heading(60, 60)),
          shapes: [],
          fieldW: 144,
          fieldH: 144,
          settings,
        });
        const optimizer = new PathOptimizer(
          start,
          mk(heading(inchX, inchY)),
          settings,
          [{ kind: "path", lineId: "a" }],
        );
        expect(
          optimizer.getCollisions().filter((m) => m.type === "boundary"),
        ).toEqual([]);
      });
    }
  }
});
