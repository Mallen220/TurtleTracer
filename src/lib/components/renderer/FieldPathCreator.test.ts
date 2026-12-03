// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import {
  createPathAtPoint,
  tryCreatePathFromDoubleClick,
} from "./FieldPathCreator";
import type { Line, Point } from "../../../types/index";
import { DEFAULT_SETTINGS } from "../../../config/defaults";

describe("FieldPathCreator", () => {
  it("creates a tangential line when there are no existing lines", () => {
    const line = createPathAtPoint({
      inchX: 20,
      inchY: 30,
      existingLines: [],
    });
    expect(line.endPoint.x).toBe(20);
    expect(line.endPoint.y).toBe(30);
    expect(line.endPoint.heading).toBe("tangential");
    expect(line.color).toBeTruthy();
    expect(line.id).toMatch(/^line-/);
  });

  it("inherits linear heading properties from preceding line", () => {
    const prevLine: Line = {
      id: "prev",
      name: "prev",
      endPoint: {
        x: 10,
        y: 10,
        heading: "linear",
        startDeg: 45,
        endDeg: 90,
      },
      controlPoints: [],
      color: "#ff0000",
      locked: false,
    };
    const line = createPathAtPoint({
      inchX: 50,
      inchY: 60,
      existingLines: [prevLine],
    });
    expect(line.endPoint.heading).toBe("linear");
    if (line.endPoint.heading === "linear") {
      expect(line.endPoint.startDeg).toBe(90);
      expect(line.endPoint.endDeg).toBe(90);
    }
  });

  it("inherits constant heading degrees from preceding line", () => {
    const prevLine: Line = {
      id: "prev",
      name: "prev",
      endPoint: {
        x: 10,
        y: 10,
        heading: "constant",
        degrees: 180,
      },
      controlPoints: [],
      color: "#ff0000",
      locked: false,
    };
    const line = createPathAtPoint({
      inchX: 50,
      inchY: 60,
      existingLines: [prevLine],
    });
    expect(line.endPoint.heading).toBe("constant");
    if (line.endPoint.heading === "constant") {
      expect(line.endPoint.degrees).toBe(180);
    }
  });

  describe("tryCreatePathFromDoubleClick", () => {
    const startPoint: Point = { x: 20, y: 20, heading: "tangential" };
    const settings = DEFAULT_SETTINGS;
    const domRect = {
      left: 0,
      top: 0,
      width: 100,
      height: 100,
    } as DOMRect;

    it("ignores double clicks on interactive elements", () => {
      const line = tryCreatePathFromDoubleClick({
        targetId: "point-1-0",
        clientX: 50,
        clientY: 50,
        domRect,
        fieldRotation: 0,
        xInvert: (v) => v,
        yInvert: (v) => v,
        snapToGrid: false,
        gridSize: 0,
        restrictDraggingToField: false,
        fieldW: 144,
        fieldH: 144,
        existingLines: [],
        startPoint,
        settings,
      });
      expect(line).toBeNull();
    });

    it("keeps a new endpoint clear of the wall by the robot's rotated extent", () => {
      const line = tryCreatePathFromDoubleClick({
        targetId: "field-canvas",
        clientX: 0,
        clientY: 0,
        domRect,
        fieldRotation: 0,
        xInvert: (v) => v,
        yInvert: (v) => v,
        snapToGrid: false,
        gridSize: 0,
        restrictDraggingToField: true,
        fieldW: 144,
        fieldH: 144,
        existingLines: [],
        startPoint: { x: 20, y: 20, heading: "constant", degrees: 0 },
        settings: { ...settings, rLength: 20, rWidth: 12, safetyMargin: 2 },
      });
      // Tangential from (20,20) to the corner faces 225 deg; the robot padded by
      // 2 is 24 x 16, so it reaches (24 + 16) * .707 / 2 = 14.14.
      expect(line?.endPoint.x).toBeCloseTo(14.14, 1);
      expect(line?.endPoint.y).toBeCloseTo(14.14, 1);
    });

    it("creates a new path on empty field space", () => {
      const line = tryCreatePathFromDoubleClick({
        targetId: "field-canvas",
        clientX: 50,
        clientY: 50,
        domRect,
        fieldRotation: 0,
        xInvert: (v) => v,
        yInvert: (v) => v,
        snapToGrid: false,
        gridSize: 0,
        restrictDraggingToField: false,
        fieldW: 144,
        fieldH: 144,
        existingLines: [],
        startPoint,
        settings,
      });
      expect(line).toBeDefined();
      expect(line?.endPoint.x).toBe(50);
      expect(line?.endPoint.y).toBe(50);
    });
  });
});
