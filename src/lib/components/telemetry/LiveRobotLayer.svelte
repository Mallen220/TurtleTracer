<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { robotPose, liveTrail } from "../../telemetryStore";
  import { settingsStore } from "../../projectStore";
  import type { ScaleFunction } from "../../../types";
  import { DEFAULT_ROBOT_LENGTH, DEFAULT_ROBOT_WIDTH } from "../../../config";

  interface Props {
    x: ScaleFunction;
    y: ScaleFunction;
  }

  let { x, y }: Props = $props();

  // The same size the simulated robot is drawn at.
  let robotLength = $derived($settingsStore.rLength || DEFAULT_ROBOT_LENGTH);
  let robotWidth = $derived($settingsStore.rWidth || DEFAULT_ROBOT_WIDTH);

  let pose = $derived($robotPose);

  // `$robotPose` is live telemetry in radians; SVG rotates clockwise.
  let rotation = $derived(pose ? -((pose.heading * 180) / Math.PI) : 0);

  // Calculate pixel dimensions
  let widthPx = $derived(Math.abs(x(robotLength) - x(0)));
  let heightPx = $derived(Math.abs(x(robotWidth) - x(0)));

  // The route the live robot has driven, one polyline per unbroken stretch.
  let trail = $derived(
    $liveTrail
      .filter((segment) => segment.length > 1)
      .map((segment) => segment.map((p) => `${x(p.x)},${y(p.y)}`).join(" ")),
  );
</script>

{#each trail as points}
  <polyline
    {points}
    fill="none"
    stroke="#22c55e"
    stroke-width="2"
    stroke-opacity="0.8"
    stroke-linejoin="round"
    stroke-linecap="round"
    pointer-events="none"
  />
{/each}

{#if pose}
  <g transform="translate({x(pose.x)}, {y(pose.y)}) rotate({rotation})">
    <rect
      x={-widthPx / 2}
      y={-heightPx / 2}
      width={widthPx}
      height={heightPx}
      fill="rgba(0, 255, 0, 0.2)"
      stroke="#22c55e"
      stroke-width="2"
      stroke-dasharray="8 4"
      pointer-events="none"
    />
    <!-- Orientation line (forward direction) -->
    <!-- Assuming standard: 0 degrees is right (positive X). But in robot frame? -->
    <!-- Usually 0 is 'forward' relative to chassis? Or 0 is right? -->
    <!-- If chassis is rectangle, length is X-axis size? -->
    <!-- Draw a line from center to right edge (local X) -->
    <line
      x1="0"
      y1="0"
      x2={widthPx / 2}
      y2="0"
      stroke="#22c55e"
      stroke-width="2"
    />

    <!-- Center Point -->
    <circle cx="0" cy="0" r="2" fill="#22c55e" />
  </g>
{/if}
