<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { diffResult } from "../../diffStore";
  import { formatDisplayDistance } from "../../../utils/coordinates";
  import type { Settings } from "../../../types";
  import { PlusCircleIcon, MinusCircleIcon, PenIcon } from "../icons";
  import { ui } from "../../ui";

  interface Props {
    settings: Settings;
  }

  let { settings }: Props = $props();
  let result = $derived($diffResult);

  let addedEvents = $derived(
    result ? result.eventDiff.filter((e) => e.changeType === "added") : [],
  );
  let removedEvents = $derived(
    result ? result.eventDiff.filter((e) => e.changeType === "removed") : [],
  );
  let changedEvents = $derived(
    result ? result.eventDiff.filter((e) => e.changeType === "changed") : [],
  );

  let pathChanges = $derived(
    result
      ? [
          ...result.addedLines.map((l) => ["Added", l.name]),
          ...result.removedLines.map((l) => ["Removed", l.name]),
          ...result.changedLines.map((c) => ["Changed", c.new.name]),
        ].map(([verb, name]) => `${verb} ${name || "an unnamed path"}`)
      : [],
  );
  let changeCount = $derived(
    pathChanges.length +
      addedEvents.length +
      removedEvents.length +
      changedEvents.length,
  );

  const LEGEND = [
    ["bg-red-500", "Last commit"],
    ["bg-green-500", "Changed since"],
    ["bg-blue-500", "Unchanged"],
  ];

  function formatNum(n: number) {
    return n.toFixed(2);
  }

  function formatDiff(n: number) {
    return (n > 0 ? "+" : "") + n.toFixed(2);
  }
</script>

<div
  class="w-full h-full flex flex-col bg-neutral-50 dark:bg-neutral-900 overflow-y-auto"
>
  {#if result}
    <div class="p-4 space-y-6">
      <ul
        class="flex flex-wrap gap-4 text-xs text-neutral-700 dark:text-neutral-300"
        aria-label="Colours on the field"
      >
        {#each LEGEND as [colour, label]}
          <li class="flex items-center gap-1.5">
            <span class="h-1 w-5 rounded-full {colour}"></span>{label}
          </li>
        {/each}
      </ul>

      <!-- Stats Overview -->
      <div class="grid grid-cols-2 gap-4">
        <div class="{ui.card} p-4">
          <p class="{ui.heading} mb-1">Total Time</p>
          <div class="flex items-baseline gap-2">
            <span
              class="text-2xl font-bold text-neutral-900 dark:text-neutral-100"
              >{formatNum(result.statsDiff.time.new)}s</span
            >
            {#if result.statsDiff.time.diff !== 0}
              <span
                class="text-sm font-semibold {result.statsDiff.time.diff > 0
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-green-700 dark:text-green-400'}"
              >
                {formatDiff(result.statsDiff.time.diff)}s
              </span>
            {/if}
          </div>
        </div>

        <div class="{ui.card} p-4">
          <p class="{ui.heading} mb-1">Total Distance</p>
          <div class="flex items-baseline gap-2">
            <span
              class="text-2xl font-bold text-neutral-900 dark:text-neutral-100"
              >{formatDisplayDistance(
                result.statsDiff.distance.new,
                settings,
                2,
              )}</span
            >
            {#if result.statsDiff.distance.diff !== 0}
              <span
                class="text-sm font-semibold text-neutral-500 dark:text-neutral-400"
              >
                {(result.statsDiff.distance.diff > 0 ? "+" : "") +
                  formatDisplayDistance(
                    Math.abs(result.statsDiff.distance.diff),
                    settings,
                    2,
                  ).replaceAll("-", "")}
              </span>
            {/if}
          </div>
        </div>
      </div>

      <!-- Events Log -->
      <div class="space-y-3">
        <h2
          class="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2"
        >
          Changes Log
          <span class={ui.badge.neutral}>
            {changeCount}
          </span>
        </h2>

        {#if pathChanges.length}
          <ul
            class="{ui.card} divide-y divide-neutral-200 dark:divide-neutral-700"
          >
            {#each pathChanges as change}
              <li
                class="px-4 py-2 text-sm text-neutral-800 dark:text-neutral-200"
              >
                {change}
              </li>
            {/each}
          </ul>
        {/if}

        {#if changeCount === 0}
          <div class="{ui.card} p-8 text-center border-dashed">
            <p class="text-neutral-500 dark:text-neutral-400 text-sm">
              {result.statsDiff.time.diff === 0
                ? "No changes since the last commit."
                : "Paths and events are unchanged. The difference comes from waits, turns or settings."}
            </p>
          </div>
        {:else if addedEvents.length + removedEvents.length + changedEvents.length}
          <div
            class="{ui.card} divide-y divide-neutral-200 dark:divide-neutral-700 overflow-hidden"
          >
            {#each addedEvents as item}
              <div
                class="p-4 flex items-start gap-4 hover:bg-green-50/50 dark:hover:bg-green-900/10 transition-colors"
              >
                <div
                  class="mt-1 flex-none w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center"
                >
                  <PlusCircleIcon
                    className="size-3 text-green-600 dark:text-green-400"
                  />
                </div>
                <div>
                  <p
                    class="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-0.5"
                  >
                    Event Added
                  </p>
                  <p
                    class="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed"
                  >
                    {item.description}
                  </p>
                </div>
              </div>
            {/each}

            {#each removedEvents as item}
              <div
                class="p-4 flex items-start gap-4 hover:bg-red-50/50 dark:hover:bg-red-900/10 transition-colors"
              >
                <div
                  class="mt-1 flex-none w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center"
                >
                  <MinusCircleIcon
                    className="size-3 text-red-600 dark:text-red-400"
                  />
                </div>
                <div>
                  <p
                    class="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-0.5"
                  >
                    Event Removed
                  </p>
                  <p
                    class="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed"
                  >
                    {item.description}
                  </p>
                </div>
              </div>
            {/each}

            {#each changedEvents as item}
              <div
                class="p-4 flex items-start gap-4 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-colors"
              >
                <div
                  class="mt-1 flex-none w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center"
                >
                  <PenIcon
                    className="size-3 text-blue-600 dark:text-blue-400"
                  />
                </div>
                <div class="flex-1">
                  <div class="flex items-center gap-2 mb-2">
                    <p
                      class="text-sm font-semibold text-neutral-900 dark:text-neutral-100"
                    >
                      {item.name}
                    </p>
                    {#if item.parentName}
                      <span
                        class="text-xs text-neutral-500 dark:text-neutral-400"
                        >in {item.parentName}</span
                      >
                    {/if}
                  </div>
                  {#if item.details && item.details.length > 0}
                    <div
                      class="grid grid-cols-[auto_1fr_auto_1fr] gap-x-3 gap-y-2 items-center text-xs"
                    >
                      {#each item.details as detail}
                        <span
                          class="text-neutral-500 dark:text-neutral-400 font-medium"
                          >{detail.property}:</span
                        >
                        <span
                          class="text-red-500 line-through dark:text-red-400"
                          >{detail.oldVal}</span
                        >
                        <span class="text-neutral-500 dark:text-neutral-400"
                          >→</span
                        >
                        <span
                          class="text-green-600 dark:text-green-400 font-medium"
                          >{detail.newVal}</span
                        >
                      {/each}
                    </div>
                  {:else}
                    <p class="text-xs text-neutral-500 dark:text-neutral-400">
                      {item.description}
                    </p>
                  {/if}
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  {:else}
    <div
      class="flex flex-col items-center justify-center h-full gap-4 text-center p-8"
    >
      <div
        class="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"
      ></div>
      <div>
        <p class="text-neutral-900 dark:text-neutral-100 font-medium">
          Computing Diff
        </p>
        <p class="text-neutral-500 dark:text-neutral-400 text-sm">
          Comparing against the last committed version...
        </p>
      </div>
    </div>
  {/if}
</div>
