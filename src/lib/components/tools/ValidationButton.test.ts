// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { fireEvent, render } from "@testing-library/svelte";
import { get } from "svelte/store";
import ValidationButton from "./ValidationButton.svelte";
import { settingsStore } from "../../projectStore";

describe("ValidationButton", () => {
  it("steps through the check modes on each click", async () => {
    settingsStore.update((s) => ({
      ...s,
      continuousValidation: false,
      validationDisabled: false,
    }));
    const view = render(ValidationButton);
    const button = view.getByTitle("Toggle Validation");
    const mode = () => {
      const s = get(settingsStore);
      return [s.continuousValidation, s.validationDisabled];
    };

    await fireEvent.click(button);
    expect(mode()).toEqual([true, false]);
    await fireEvent.click(button);
    expect(mode()).toEqual([false, true]);
    await fireEvent.click(button);
    expect(mode()).toEqual([false, false]);
  });
});
