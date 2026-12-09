<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import type { Point, Line, BasePoint } from "../../../types";
  import { getCurvePoint } from "../../../utils/math";
  import { settingsStore } from "../../projectStore";

  interface Props {
    startPoint: Point;
    lines: Line[];
    width?: number;
    height?: number;
    fieldImage?: string | null;
  }

  let {
    startPoint,
    lines,
    width = 100,
    height = 100,
    fieldImage = null,
  }: Props = $props();

  // The field keeps its shape, as large as fits, centred in the box.
  let fieldW = $derived($settingsStore.fieldWidth ?? 144);
  let fieldH = $derived($settingsStore.fieldHeight ?? 144);
  let pxPerInch = $derived(Math.min(width / fieldW, height / fieldH));
  let boxW = $derived(fieldW * pxPerInch);
  let boxH = $derived(fieldH * pxPerInch);
  let offsetX = $derived((width - boxW) / 2);
  let offsetY = $derived((height - boxH) / 2);

  const scaleX = (v: number) => offsetX + v * pxPerInch;
  const scaleY = (v: number) => offsetY + boxH - v * pxPerInch;

  const isValidPoint = (p: unknown): p is BasePoint =>
    !!p &&
    typeof (p as BasePoint).x === "number" &&
    typeof (p as BasePoint).y === "number";

  // Files come from disk, so skip anything malformed rather than crash.
  function getPathD(start: Point, pathLines: Line[]): string {
    if (!start) return "";

    let d = `M ${scaleX(start.x)} ${scaleY(start.y)}`;
    let current: BasePoint = start;

    for (const line of pathLines ?? []) {
      if (!isValidPoint(line?.endPoint)) continue;
      const end = line.endPoint;
      const cps = (line.controlPoints ?? []).filter(isValidPoint);

      if (cps.length === 0) {
        d += ` L ${scaleX(end.x)} ${scaleY(end.y)}`;
      } else {
        // Approximate the curve with short straight segments, using more of
        // them for higher-degree curves.
        const curve = [current, ...cps, end];
        const degree = curve.length - 1;
        const samples = Math.min(
          48,
          Math.max(10, Math.ceil((10 * degree) / 1.5)),
        );
        for (let s = 1; s <= samples; s++) {
          const pt = getCurvePoint(s / samples, curve);
          d += ` L ${scaleX(pt.x)} ${scaleY(pt.y)}`;
        }
      }
      current = end;
    }

    return d;
  }

  let endPoint = $derived(lines.at(-1)?.endPoint);
</script>

<div
  class="relative bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 overflow-hidden"
  style="width: {width}px; height: {height}px; border-radius: 4px;"
>
  <svg {width} {height} viewBox="0 0 {width} {height}" class="block">
    {#if fieldImage}
      <!-- Stretched over the field, like the main view. -->
      <image
        href={fieldImage}
        x={offsetX}
        y={offsetY}
        width={boxW}
        height={boxH}
        preserveAspectRatio="none"
      />
    {/if}
    <rect
      x={offsetX}
      y={offsetY}
      width={boxW}
      height={boxH}
      fill="none"
      stroke={fieldImage ? "none" : "#ccc"}
    />

    <!-- Path -->
    <path
      d={getPathD(startPoint, lines)}
      fill="none"
      stroke="#3b82f6"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />

    <!-- Start Point -->
    {#if startPoint}
      <circle
        cx={scaleX(startPoint.x)}
        cy={scaleY(startPoint.y)}
        r="3"
        fill="#10b981"
      />
    {/if}

    <!-- End Point -->
    {#if endPoint}
      <circle
        cx={scaleX(endPoint.x)}
        cy={scaleY(endPoint.y)}
        r="3"
        fill="#ef4444"
      />
    {/if}
  </svg>
</div>
