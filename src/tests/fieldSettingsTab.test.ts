// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { render, screen, fireEvent } from "@testing-library/svelte";
import { describe, it, expect, beforeEach } from "vitest";
import { get } from "svelte/store";
import FieldSettingsTab from "../lib/components/settings/tabs/FieldSettingsTab.svelte";
import { shapesStore } from "../lib/projectStore";
import { DEFAULT_SETTINGS } from "../config/defaults";

const shape = () =>
  ({
    id: "s",
    name: "box",
    vertices: [
      { x: 10, y: 20 },
      { x: 30, y: 40 },
    ],
    color: "#000",
    fillColor: "#000",
  }) as any;

function mount() {
  render(FieldSettingsTab, {
    settings: { ...DEFAULT_SETTINGS, fieldWidth: 144, fieldHeight: 144 },
    searchQuery: "",
  });
  return screen.getByLabelText("Width (X)") as HTMLInputElement;
}

describe("Field size", () => {
  beforeEach(() => shapesStore.set([shape()]));

  it("scales obstacles once, when editing ends", async () => {
    const width = mount();
    await fireEvent.input(width, { target: { value: "0" } });
    expect(get(shapesStore)[0].vertices[0]).toEqual({ x: 10, y: 20 });
    await fireEvent.input(width, { target: { value: "72" } });
    await fireEvent.change(width);
    expect(get(shapesStore)[0].vertices[0]).toEqual({ x: 5, y: 20 });
  });

  it("puts back a size outside the range and leaves obstacles alone", async () => {
    const width = mount();
    await fireEvent.input(width, { target: { value: "0" } });
    await fireEvent.change(width);
    expect(width.value).toBe("144");
    expect(get(shapesStore)[0].vertices[0]).toEqual({ x: 10, y: 20 });
  });
});
