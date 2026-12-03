// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import type { Line, Point, Settings } from "../../../types/index";
import { getRandomColor } from "../../../utils";
import { getTransformedCoordinates } from "./CoordinateTransform";
import { makeId } from "../../../utils/nameGenerator";
import { getLineEndHeading } from "../../../utils/math";
import { robotLimits } from "./FieldDragHandler";

export interface CreatePathAtPointOptions {
  inchX: number;
  inchY: number;
  existingLines: Line[];
}

/**
 * Creates a new Line object at the specified coordinates, automatically matching
 * or adapting the heading format to follow the preceding path segment.
 */
export function createPathAtPoint(options: CreatePathAtPointOptions): Line {
  const { inchX, inchY, existingLines } = options;
  const prevEndPoint =
    existingLines.length > 0 ? existingLines.at(-1)?.endPoint : null;

  let endPoint: Point;
  if (!prevEndPoint) {
    endPoint = {
      x: inchX,
      y: inchY,
      heading: "tangential",
      reverse: false,
    };
  } else if (prevEndPoint.heading === "linear") {
    const linPrev = prevEndPoint as Extract<Point, { heading: "linear" }>;
    const deg = linPrev.endDeg ?? linPrev.startDeg ?? 0;
    endPoint = {
      x: inchX,
      y: inchY,
      heading: "linear",
      startDeg: deg,
      endDeg: deg,
    };
  } else if (prevEndPoint.heading === "constant") {
    endPoint = {
      x: inchX,
      y: inchY,
      heading: "constant",
      degrees: prevEndPoint.degrees ?? 0,
    };
  } else {
    endPoint = {
      x: inchX,
      y: inchY,
      heading: "tangential",
      reverse: prevEndPoint.reverse ?? false,
    };
  }

  return {
    id: makeId("line"),
    name: "",
    endPoint,
    controlPoints: [],
    color: getRandomColor(),
    locked: false,
  };
}

export interface CreatePathFromEventOptions {
  targetId: string | undefined;
  clientX: number;
  clientY: number;
  domRect: DOMRect;
  fieldRotation: number;
  xInvert: (v: number) => number;
  yInvert: (v: number) => number;
  snapToGrid: boolean;
  gridSize: number;
  restrictDraggingToField: boolean;
  fieldW: number;
  fieldH: number;
  existingLines: Line[];
  startPoint: Point;
  settings: Settings;
}

/**
 * Validates double click target and creates a new Line if clicked on empty field area.
 */
export function tryCreatePathFromDoubleClick(
  options: CreatePathFromEventOptions,
): Line | null {
  const { targetId } = options;
  if (
    targetId &&
    (targetId.startsWith("point") ||
      targetId.startsWith("obstacle") ||
      targetId.startsWith("line"))
  ) {
    return null;
  }

  const transformed = getTransformedCoordinates(
    options.clientX,
    options.clientY,
    options.domRect,
    options.fieldRotation || 0,
  );
  let inchX = options.xInvert(transformed.x);
  let inchY = options.yInvert(transformed.y);

  if (options.snapToGrid && options.gridSize > 0) {
    inchX = Math.round(inchX / options.gridSize) * options.gridSize;
    inchY = Math.round(inchY / options.gridSize) * options.gridSize;
  }
  const line = createPathAtPoint({
    inchX,
    inchY,
    existingLines: options.existingLines,
  });
  if (options.restrictDraggingToField) {
    // The new line's heading may follow the path (tangential), so clamp the
    // point the line already has.
    const prev = options.existingLines.at(-1)?.endPoint ?? options.startPoint;
    const { minX, maxX, minY, maxY } = robotLimits(
      getLineEndHeading(line, prev),
      options.settings,
      false,
      options.fieldW,
      options.fieldH,
    );
    line.endPoint.x = Math.max(minX, Math.min(maxX, inchX));
    line.endPoint.y = Math.max(minY, Math.min(maxY, inchY));
  }
  return line;
}
