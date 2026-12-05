// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect, beforeEach } from "vitest";
import { render } from "@testing-library/svelte";
import LiveRobotLayer from "../lib/components/telemetry/LiveRobotLayer.svelte";
import { telemetryState } from "../lib/telemetryStore";
import { settingsStore } from "../lib/projectStore";
import { DEFAULT_SETTINGS } from "../config/defaults";

const scale = (v: number) => v * 2;

beforeEach(() => {
  telemetryState.set({
    status: "CONNECTED",
    packet: { robotPose: { x: 10, y: 20, heading: 0 } } as never,
    fps: 0,
  });
});

describe("LiveRobotLayer", () => {
  it("draws the live robot at the robot size from settings", () => {
    settingsStore.set({ ...DEFAULT_SETTINGS, rLength: 24, rWidth: 12 });
    const { container } = render(LiveRobotLayer, { x: scale, y: scale });
    const body = container.querySelector("rect")!;
    expect(body.getAttribute("width")).toBe("48");
    expect(body.getAttribute("height")).toBe("24");
  });
});
