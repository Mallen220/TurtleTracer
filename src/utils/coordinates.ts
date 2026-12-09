// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
export type CoordinateSystem = "Pedro" | "FTC";

/** The settings that decide how a point is shown to the user. */
export type CoordinateSettings = {
  coordinateSystem?: CoordinateSystem;
  fieldWidth?: number;
  fieldHeight?: number;
};

/**
 * A field point (Pedro: inches from the bottom-left corner) in the user's
 * coordinates. FTC puts the origin at the field's centre, X towards the far
 * wall (field -Y) and Y to the right (field +X).
 */
export function toUser(
  point: { x: number; y: number },
  settings: CoordinateSettings = {},
): { x: number; y: number } {
  if (settings.coordinateSystem !== "FTC") return { x: point.x, y: point.y };
  const { fieldWidth = 144, fieldHeight = 144 } = settings;
  return { x: fieldHeight / 2 - point.y, y: point.x - fieldWidth / 2 };
}

/** The inverse of toUser. */
export function toField(
  point: { x: number; y: number },
  settings: CoordinateSettings = {},
): { x: number; y: number } {
  if (settings.coordinateSystem !== "FTC") return { x: point.x, y: point.y };
  const { fieldWidth = 144, fieldHeight = 144 } = settings;
  return { x: point.y + fieldWidth / 2, y: fieldHeight / 2 - point.x };
}

/**
 * Converts inches to centimeters.
 */
function inchToCm(inches: number): number {
  return inches * 2.54;
}

/**
 * Converts centimeters to inches.
 */
export function cmToInch(cm: number): number {
  return cm / 2.54;
}

/**
 * Formats a coordinate value for display based on the visualizer units setting.
 */
export function formatDisplayCoordinate(
  val: number,
  settings: { visualizerUnits?: "imperial" | "metric" },
  fractionDigits: number = 2,
): string {
  if (settings?.visualizerUnits === "metric") {
    return inchToCm(val).toFixed(fractionDigits);
  }
  return val.toFixed(fractionDigits);
}

/**
 * Formats a distance value with its unit label based on the visualizer units setting.
 */
export function formatDisplayDistance(
  val: number,
  settings: { visualizerUnits?: "imperial" | "metric" },
  fractionDigits: number = 2,
): string {
  if (settings?.visualizerUnits === "metric") {
    return `${inchToCm(val).toFixed(fractionDigits)} cm`;
  }
  return `${val.toFixed(fractionDigits)} in`;
}
