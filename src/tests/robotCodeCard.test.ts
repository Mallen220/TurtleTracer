// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { render, screen, fireEvent } from "@testing-library/svelte";
import { describe, it, expect, afterEach } from "vitest";
import MotionSettingsTabWrapper from "./MotionSettingsTabWrapper.svelte";
import { robotProject } from "../lib/robotProject";
import type { Settings } from "../types";

afterEach(() => robotProject.set(null));

describe("Your robot's code card", () => {
  it("fills every value the project has with one button", async () => {
    robotProject.set({
      root: "/team",
      constants: null,
      pedroDependency: null,
      commandLibrary: null,
      panels: false,
      pedroValues: [
        {
          setting: "xVelocity",
          value: 62.6,
          source: "maxAchievableForwardVelocity",
        },
        {
          setting: "pedroQuadraticBrakeForward",
          value: 0.002,
          source: "quadraticBrakeCoefficients",
        },
      ],
    });
    const view = render(MotionSettingsTabWrapper, {
      initial: { xVelocity: 30, pedroQuadraticBrakeForward: 0 },
    } as any);
    await fireEvent.click(
      screen.getByRole("button", { name: "Use my robot's values" }),
    );
    expect((view.component as any).getSettings() as Settings).toMatchObject({
      xVelocity: 62.6,
      pedroQuadraticBrakeForward: 0.002,
    });
  });

  it("shows no button when nothing differs", () => {
    render(MotionSettingsTabWrapper);
    expect(
      screen.queryByRole("button", { name: "Use my robot's values" }),
    ).toBeNull();
  });
});
