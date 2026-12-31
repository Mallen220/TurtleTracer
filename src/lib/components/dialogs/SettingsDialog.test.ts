// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/svelte";
import SettingsDialog from "./SettingsDialog.svelte";
import { DEFAULT_SETTINGS } from "../../../config/defaults";

vi.mock("../../../stores", () => ({
  settingsActiveTab: {
    subscribe: vi.fn((fn) => {
      fn("general");
      return () => {};
    }),
    set: vi.fn(),
  },
  theme: {
    subscribe: vi.fn((fn) => {
      fn("light");
      return () => {};
    }),
  },
}));

describe("SettingsDialog", () => {
  it("renders when isOpen is true", () => {
    const { getByText } = render(SettingsDialog, {
      isOpen: true,
      settings: DEFAULT_SETTINGS,
    });

    expect(getByText("Settings", { selector: "h2" })).toBeInTheDocument();
  });

  it("does not render when isOpen is false", () => {
    const { queryByText } = render(SettingsDialog, {
      isOpen: false,
      settings: DEFAULT_SETTINGS,
    });

    expect(queryByText("Settings", { selector: "h2" })).not.toBeInTheDocument();
  });

  it("can interact with the close button", async () => {
    const { getByLabelText } = render(SettingsDialog, {
      isOpen: true,
      settings: DEFAULT_SETTINGS,
    });

    const closeBtn = getByLabelText("Close settings");
    await fireEvent.click(closeBtn);
  });

  it("saves when save button is clicked", async () => {
    const { getByText } = render(SettingsDialog, {
      isOpen: true,
      settings: DEFAULT_SETTINGS,
    });

    const saveBtn = getByText("Done");
    await fireEvent.click(saveBtn);
  });

  it("renders the GitHub link with correct attributes next to the Settings title", () => {
    const { getByLabelText } = render(SettingsDialog, {
      isOpen: true,
      settings: DEFAULT_SETTINGS,
    });

    const link = getByLabelText("View Source Repository on GitHub");
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/Mallen220/TurtleTracer",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
