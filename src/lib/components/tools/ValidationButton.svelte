<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import {
    collisionMarkers,
    notification,
    forceShowValidation,
    selectedLineId,
    selectedPointId,
  } from "../../../stores";
  import {
    linesStore,
    sequenceStore,
    settingsStore,
    shapesStore,
  } from "../../projectStore";
  import { listIssues } from "../../../utils/validation";
  import {
    ValidIcon,
    WarningIcon,
    ErrorIcon,
    CriticalIcon,
    DisabledIcon,
  } from "../icons";
  import { ui } from "../../ui";

  let isHovering = $state(false);
  // Keyboard focus, or focus inside the list, holds it open too.
  let hasFocus = $state(false);
  let isOpen = $derived(isHovering || hasFocus);

  $effect(() => {
    $forceShowValidation = isOpen;
  });

  let issues = $derived(
    listIssues($collisionMarkers, $linesStore, $shapesStore, $sequenceStore),
  );
  let errorCount = $derived(
    new Set($collisionMarkers.map((m) => m.type || "unknown")).size ||
      // Problems with no place on the field, such as an unnamed marker.
      Math.min(issues.length, 1),
  );

  function select(index: number | undefined) {
    const line = index === undefined ? undefined : $linesStore[index];
    if (!line?.id) return;
    selectedLineId.set(line.id);
    selectedPointId.set(`point-${index! + 1}-0`);
  }

  let mode = $derived<"on-check" | "continuous" | "disabled">(
    $settingsStore.validationDisabled
      ? "disabled"
      : $settingsStore.continuousValidation
        ? "continuous"
        : "on-check",
  );

  function setMode(next: string) {
    settingsStore.update((s) => ({
      ...s,
      continuousValidation: next === "continuous",
      validationDisabled: next === "disabled",
    }));
  }

  // Clicking the indicator steps through the modes without opening the menu.
  const nextMode = {
    "on-check": ["continuous", "Continuous validation enabled"],
    continuous: ["disabled", "Validation disabled"],
    disabled: ["on-check", "Validation on check enabled"],
  } as const;

  function cycleMode() {
    const [next, message] = nextMode[mode];
    setMode(next);
    notification.set({ message, type: "info", timeout: 2000 });
  }

  let label = $derived(
    $settingsStore.validationDisabled
      ? "Path checks are off"
      : issues.length
        ? `${issues.length} path ${issues.length === 1 ? "problem" : "problems"}`
        : "No path problems",
  );
</script>

<div
  class="relative flex items-center h-full"
  onmouseenter={() => (isHovering = true)}
  onmouseleave={() => (isHovering = false)}
  onfocusin={(e) => {
    // A mouse click on the indicator shouldn't leave the list stuck open.
    const el = e.target as HTMLElement;
    if (!el.hasAttribute("aria-expanded") || el.matches(":focus-visible"))
      hasFocus = true;
  }}
  onfocusout={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null))
      hasFocus = false;
  }}
  onkeydown={(e) => {
    if (e.key === "Escape") hasFocus = isHovering = false;
  }}
  role="presentation"
>
  <button
    title="Toggle Validation"
    onclick={cycleMode}
    class={ui.iconBtn.neutral}
    aria-label={label}
    aria-expanded={isOpen}
  >
    {#if $settingsStore.validationDisabled}
      <DisabledIcon className="size-5 text-neutral-500 dark:text-neutral-400" />
    {:else if errorCount === 0}
      <ValidIcon className="size-5 text-green-600 dark:text-green-400" />
    {:else if errorCount === 1}
      <WarningIcon className="size-5 text-amber-600 dark:text-amber-400" />
    {:else if errorCount === 2}
      <ErrorIcon className="size-5 text-orange-500" />
    {:else}
      <CriticalIcon className="size-5 text-red-500" />
    {/if}
  </button>

  {#if isOpen}
    <!-- The padding bridges the gap, so the pointer can reach the list. -->
    <div class="absolute top-full right-0 pt-2 z-50">
      <div class="{ui.popover} w-72 p-3">
        <p class="text-sm font-bold text-neutral-800 dark:text-neutral-100">
          {label}
        </p>
        {#if !$settingsStore.validationDisabled && issues.length}
          <ul class="mt-1 max-h-60 overflow-y-auto">
            {#each issues as issue (issue.text)}
              <li>
                <button
                  class="w-full rounded px-1 py-1 text-left text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                  onclick={() => select(issue.index)}>{issue.text}</button
                >
              </li>
            {/each}
          </ul>
        {/if}
        <label
          class="mt-2 flex items-center justify-between gap-2 border-t border-neutral-200 pt-2 text-xs text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
        >
          Check paths
          <select
            class={ui.inputXs}
            value={mode}
            onchange={(e) => setMode(e.currentTarget.value)}
          >
            <option value="on-check">Only while this is open</option>
            <option value="continuous">All the time</option>
            <option value="disabled">Never</option>
          </select>
        </label>
      </div>
    </div>
  {/if}
</div>
