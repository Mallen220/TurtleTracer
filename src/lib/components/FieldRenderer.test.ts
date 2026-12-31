// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { CollisionMarker } from "../../types";
import { fireEvent, render } from "@testing-library/svelte";
import { settingsStore } from "../projectStore";
import FieldRenderer from "./FieldRenderer.svelte";
import * as d3 from "d3";
import { generateCollisionElements } from "./renderer/CollisionMarkerGenerator";

// Mock canvas API for JSDOM/Happy DOM
HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
  fillRect: vi.fn(),
  clearRect: vi.fn(),
  getImageData: vi.fn(() => ({ data: new Array(4) })),
  putImageData: vi.fn(),
  createImageData: vi.fn(),
  setTransform: vi.fn(),
  drawImage: vi.fn(),
  save: vi.fn(),
  fillText: vi.fn(),
  restore: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  closePath: vi.fn(),
  stroke: vi.fn(),
  translate: vi.fn(),
  scale: vi.fn(),
  rotate: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  measureText: vi.fn(() => ({ width: 0 })),
  transform: vi.fn(),
  rect: vi.fn(),
  clip: vi.fn(),
})) as any;

describe("FieldRenderer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders and re-renders at a new size", async () => {
    const { component, rerender } = render(FieldRenderer, {
      props: { onRecordChange: vi.fn(), width: 500, height: 500 },
    });
    expect(component).toBeTruthy();
    await rerender({ width: 1000, height: 800 });
  });

  it("moves the speed legend aside while the pointer is on its corner", async () => {
    settingsStore.update((v) => ({ ...v, showVelocityHeatmap: true }));
    const view = render(FieldRenderer, {
      props: { onRecordChange: vi.fn(), width: 500, height: 500 },
    });
    const legend = view.getByLabelText("Speed colours");
    const move = (clientX: number, clientY: number) =>
      fireEvent(
        legend.parentElement!,
        new MouseEvent("pointermove", { clientX, clientY, bubbles: true }),
      );

    await move(5, 5);
    expect(legend.className).toContain("right-2");
    await move(250, 250);
    expect(legend.className).toContain("left-2");
    settingsStore.update((v) => ({ ...v, showVelocityHeatmap: false }));
  });

  it("tests boundary collision logic via generateCollisionElements", () => {
    const x = d3.scaleLinear().domain([0, 144]).range([0, 1000]);
    const y = d3.scaleLinear().domain([0, 144]).range([1000, 0]);
    const uiLength = (inches: number) => inches * 10;

    const markers = [
      { x: 0, y: 0, type: "boundary", time: 0 },
      { x: 10, y: 10, type: "robot", time: 1 },
      { x: 20, y: 20, type: "zero-length", time: 2 },
      { x: 30, y: 30, type: "keep-in", time: 3 },
    ] as CollisionMarker[];

    const lines: any[] = [];
    const startPoint: any = { x: 0, y: 0 };
    const timePrediction: any = null;

    const elements = generateCollisionElements(
      markers,
      lines,
      startPoint,
      timePrediction,
      { x, y, uiLength } as any,
    );

    expect(elements.length).toBe(4);

    // Asserting boundary orange color
    const [glow, circle] = elements[0].children as any[];
    expect(glow.fill).toBe("rgba(249, 115, 22, 0.3)");
    expect(circle.fill).toBe("rgba(249, 115, 22, 0.5)");
  });
});
