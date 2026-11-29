// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { untrack } from "svelte";
import { focusOnRequest, type FocusTarget } from "./focusOnRequest";

/**
 * `focusOnRequest` as an attachment, for components that pass it on to an inner
 * input (`{@attach focusAttach(() => ({ id, field }))}`).
 *
 * An attachment re-runs when anything it reads changes, and each run would
 * pick up the last focus request again (the store never clears it). So make
 * the action once and only update its target afterwards.
 */
export function focusAttach(target: () => FocusTarget) {
  return (node: HTMLElement) => {
    const action = focusOnRequest(node, untrack(target));
    $effect(() => action.update(target()));
    return action.destroy;
  };
}
