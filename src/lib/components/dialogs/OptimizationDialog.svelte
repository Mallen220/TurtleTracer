<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import type {
    Line,
    Point,
    SequenceItem,
    Settings,
    Shape,
  } from "../../../types/index";
  import SectionHeader from "../common/SectionHeader.svelte";
  import {
    LockIcon,
    SpinnerIcon,
    PlayIcon,
    TriangleWarningIcon,
  } from "../icons/index";
  import {
    PathOptimizer,
    type OptimizationResult,
  } from "../../../utils/pathOptimizer";
  import { formatTime } from "../../../utils";
  import { calculatePathTime } from "../../../utils/timeCalculator";
  import { findSharpJunctions } from "../../../utils/timeCalculator/chainMeta";
  import {
    dimmedLinesStore,
    notification,
    selectedLineId,
    selectedPointId,
  } from "../../../stores";
  import { onDestroy } from "svelte";
  import { ui } from "../../ui";

  let progress = $state(0);
  let currentBestTime = $state(0);
  // Sharp chained corners left in the optimized path. They are warnings, not
  // reasons to reject the result.
  let sharpCornerCount = $state(0);
  // The start (0) or end point that stops the optimizer from running at all.
  let errorPoint = $state<number | undefined>();
  // Only for this run, not a saved setting: whether chained paths are timed
  // with the robot cutting and swinging wide at the corners.
  let chainCorrection = $state(true);
  let optimizedWithoutCorrection = $state(false);
  // The optimizer found nothing better than the path as it is, which is then
  // all it gives back.
  let noImprovement = $state(false);
  // How much faster the best path it found was, though it wasn't worth using.
  let unusedGain = $state(0);
  let showPreview = $state(true);
  interface Props {
    isOpen?: boolean;
    startPoint: Point;
    lines: Line[];
    settings?: Settings | undefined;
    sequence: SequenceItem[];
    shapes?: Shape[];
    onApply: (newLines: Line[]) => void;
    onPreviewChange?: ((lines: Line[] | null) => void) | null;
    isRunning?: boolean;
    optimizedLines?: Line[] | null;
    optimizationFailed?: boolean;
    optimizationError?: string;
    collapsed?: boolean;
  }

  let {
    isOpen = $bindable(false),
    startPoint,
    lines,
    settings = undefined,
    sequence,
    shapes = [],
    onApply,
    onPreviewChange = null,
    isRunning = $bindable(false),
    optimizedLines = $bindable(null),
    optimizationFailed = $bindable(false),
    optimizationError = $bindable(""),
  }: Props = $props();

  let hasChains = $derived(
    sequence.some(
      (item, i) =>
        item.kind === "path" &&
        i > 0 &&
        (item.isChain === true ||
          lines.find((l) => l.id === item.lineId)?.isChain === true),
    ),
  );

  let _lastIsOpen = $state(isOpen);
  let internalCollapsed = $state(!isOpen);

  $effect(() => {
    if (isOpen !== _lastIsOpen) {
      _lastIsOpen = isOpen;
      internalCollapsed = !isOpen;
    }
  });

  $effect(() => {
    if (internalCollapsed === isOpen) {
      isOpen = !internalCollapsed;
      _lastIsOpen = isOpen;
    }
  });

  let selectionState: Record<string, boolean> = $state({});

  $effect(() => {
    lines.forEach((l, idx) => {
      const id = l.id || `idx-${idx}`;
      if (selectionState[id] === undefined) {
        selectionState[id] = true;
      }
    });
  });

  $effect(() => {
    const unselectedIds = lines
      .filter((l, idx) => {
        const id = l.id || `idx-${idx}`;
        return selectionState[id] === false;
      })
      .map((l) => l.id as string)
      .filter((id) => !!id);

    dimmedLinesStore.set(unselectedIds);
  });

  function toggleSelection(id: string) {
    selectionState[id] = !selectionState[id];
    selectionState = selectionState;
  }

  function selectAll() {
    lines.forEach((l, idx) => {
      const id = l.id || `idx-${idx}`;
      selectionState[id] = true;
    });
    selectionState = selectionState;
  }

  function deselectAll() {
    lines.forEach((l, idx) => {
      const id = l.id || `idx-${idx}`;
      selectionState[id] = false;
    });
    selectionState = selectionState;
  }

  onDestroy(() => {
    dimmedLinesStore.set([]);
  });

  let optimizer: PathOptimizer | null = null;
  let isStopping = $state(false);

  function restoreUnselectedLocks(previewLines: Line[]) {
    previewLines.forEach((line, idx) => {
      const originalLine = lines[idx];
      if (!originalLine) return;
      const id = originalLine.id || `idx-${idx}`;
      if (!selectionState[id]) {
        line.locked = originalLine.locked;
      }
    });
  }

  // What the result was worked out from. It's no use once that changes.
  let optimizedFrom = "";
  let startTime = $state(0);
  const inputs = () => JSON.stringify([startPoint, lines, sequence, shapes]);

  $effect(() => {
    if (isRunning || optimizedLines === null) return;
    if (inputs() === optimizedFrom) return;
    optimizedLines = null;
    progress = 0;
    onPreviewChange?.(null);
    notification.set({
      message: "The paths changed, so the optimized result was discarded.",
      type: "info",
      timeout: 4000,
    });
  });

  export async function startOptimization() {
    optimizedFrom = inputs();
    startTime = settings
      ? calculatePathTime(startPoint, lines, settings, sequence).totalTime
      : 0;
    isRunning = true;
    progress = 0;
    optimizationFailed = false;
    optimizationError = "";
    errorPoint = undefined;
    sharpCornerCount = 0;
    noImprovement = false;
    unusedGain = 0;
    isStopping = false;
    showPreview = true;

    if (settings) {
      const linesToOptimize = $state.snapshot(lines).map((l, idx) => {
        const id = l.id || `idx-${idx}`;
        if (!selectionState[id]) {
          l.locked = true;
        }
        return l;
      });

      optimizer = new PathOptimizer(
        startPoint,
        linesToOptimize,
        settings,
        sequence,
        shapes,
        { chainCorrection },
      );
      optimizedWithoutCorrection = hasChains && !chainCorrection;
    } else {
      isRunning = false;
      return;
    }

    if (!optimizer) {
      isRunning = false;
      return;
    }

    const optimizationResult = await optimizer.optimize(
      (result: OptimizationResult) => {
        progress = result.generation;
        currentBestTime = result.bestTime;

        if (showPreview && onPreviewChange && result.bestLines) {
          const previewLines = $state.snapshot(result.bestLines);
          restoreUnselectedLocks(previewLines);
          onPreviewChange(previewLines);
        }
      },
    );

    optimizedLines = optimizationResult.lines;

    if (optimizedLines) {
      restoreUnselectedLocks(optimizedLines);
    }

    if (optimizationResult.error) {
      optimizationError = optimizationResult.error;
      errorPoint = optimizationResult.errorPoint;
    }

    const finalBestTime = optimizationResult.bestTime;
    optimizationFailed = finalBestTime >= 10000 || !!optimizationError;
    noImprovement =
      optimizationResult.improved === false && !optimizationFailed;
    unusedGain = noImprovement ? (optimizationResult.gain ?? 0) : 0;
    sharpCornerCount = optimizedLines
      ? findSharpJunctions(startPoint, optimizedLines, sequence).length
      : 0;

    isRunning = false;
    isStopping = false;
    optimizer = null;
    showPreview = true;

    if (onPreviewChange) {
      onPreviewChange(optimizedLines);
    }
  }

  function showErrorPoint() {
    if (errorPoint === undefined) return;
    selectedLineId.set(lines[Math.max(0, errorPoint - 1)]?.id ?? null);
    selectedPointId.set(`point-${errorPoint}-0`);
  }

  export function handleApply() {
    if (optimizationFailed) return;
    if (optimizedLines) {
      const result = optimizedLines;
      onApply(result);

      progress = 0;
      optimizedLines = null;
      showPreview = true;
      optimizationFailed = false;
      optimizationError = "";
      sharpCornerCount = 0;
      noImprovement = false;
      unusedGain = 0;
      optimizedWithoutCorrection = false;
      if (onPreviewChange) onPreviewChange(null);

      isOpen = false;
    }
  }

  export function handleClose() {
    if (isRunning) return;
    isOpen = false;
    progress = 0;
    optimizedLines = null;
    showPreview = true;
    optimizationFailed = false;
    optimizationError = "";
    if (onPreviewChange) onPreviewChange(null);
  }

  export function stopOptimization() {
    if (!optimizer) return;
    isStopping = true;
    optimizer.stop();
  }

  export function togglePreview() {
    showPreview = !showPreview;
    if (onPreviewChange) {
      onPreviewChange(
        showPreview && !optimizationFailed ? optimizedLines : null,
      );
    }
  }

  $effect(() => {
    if (optimizationFailed && showPreview) {
      showPreview = false;
      if (onPreviewChange) onPreviewChange(null);
    }
  });
</script>

<div class="{ui.card} flex flex-col w-full overflow-hidden mb-4">
  <SectionHeader title="Path Optimization" bind:collapsed={internalCollapsed} />

  {#if isOpen}
    <div
      class="p-4 space-y-4 border-t border-neutral-200 dark:border-neutral-700"
    >
      <details class="text-sm text-neutral-500 dark:text-neutral-400 group">
        <summary
          class="cursor-pointer font-medium hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors list-none appearance-none [&::-webkit-details-marker]:hidden flex items-center gap-1"
        >
          <PlayIcon
            className="size-4 transition-transform group-open:rotate-90 text-neutral-500 dark:text-neutral-400"
          />
          About Path Optimization
        </summary>
        <div class="mt-2 text-xs leading-relaxed">
          The optimizer uses a genetic algorithm to adjust control points to
          minimize total travel time. Locking paths and adjusting settings can
          help guide the optimization process. Additionally, obstacles on the
          field will be considered to avoid collisions. You can help the
          optimization process by creating an initial path that avoids
          obstacles. Make sure to review the optimized path before applying it.
        </div>
      </details>

      {#if !isRunning && optimizedLines === null}
        <details
          class="space-y-2 text-sm text-neutral-500 dark:text-neutral-400 group"
        >
          <summary
            class="flex justify-between items-center cursor-pointer list-none appearance-none [&::-webkit-details-marker]:hidden"
          >
            <div class="flex items-center gap-1">
              <PlayIcon
                className="size-4 transition-transform group-open:rotate-90 text-neutral-500 dark:text-neutral-400"
              />
              <span
                class="text-xs font-semibold uppercase text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors"
                >Paths to Optimize</span
              >
            </div>
            <div class="flex gap-2 items-center">
              <button
                onclick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  selectAll();
                }}
                class="{ui.link} text-xs">All</button
              >
              <button
                onclick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  deselectAll();
                }}
                class="{ui.link} text-xs">None</button
              >
            </div>
          </summary>
          <div class="{ui.card} max-h-32 overflow-y-auto p-2 space-y-1 mt-2">
            {#each lines as line, i (line.id || i)}
              {@const id = line.id || `idx-${i}`}
              <label
                class="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800 rounded px-1 py-0.5"
              >
                <input
                  type="checkbox"
                  checked={selectionState[id]}
                  onchange={() => toggleSelection(id)}
                  class={ui.checkbox}
                />
                <span class="truncate flex-1"
                  >{line.name || `Path ${i + 1}`}</span
                >
                {#if line.locked}
                  <LockIcon
                    className="size-4 text-amber-600 dark:text-amber-400"
                  />
                {/if}
              </label>
            {/each}
            {#if lines.length === 0}
              <div
                class="text-xs text-neutral-500 dark:text-neutral-400 italic text-center py-2"
              >
                No paths available
              </div>
            {/if}
          </div>
        </details>
      {/if}

      {#if isRunning || optimizedLines !== null}
        <div
          class="{ui.well} flex items-center justify-between p-3 text-sm font-mono"
        >
          <span class="text-neutral-500 dark:text-neutral-400"
            >Gen {progress}</span
          >
          <span class="font-medium text-blue-600 dark:text-blue-400">
            {#if optimizationFailed}
              No valid path
            {:else}
              {currentBestTime > 1000
                ? "Validating..."
                : currentBestTime > 0
                  ? ""
                  : "--"}
              {#if currentBestTime > 0 && currentBestTime <= 1000}
                <span class="text-neutral-500 dark:text-neutral-400"
                  >{formatTime(startTime)} →</span
                >
                <span>{formatTime(currentBestTime)}</span>
              {/if}
            {/if}
          </span>
        </div>
      {/if}

      {#if !isRunning && !optimizationFailed && optimizedLines !== null}
        <div class="flex gap-2 my-2">
          <button onclick={togglePreview} class={ui.btnSm.secondary}>
            {showPreview ? "Hide Preview" : "Show Preview"}
          </button>
        </div>
        {#if showPreview}
          <p class="text-xs text-neutral-600 dark:text-neutral-400">
            On the field, dashed blue is the proposed route. Solid lines are
            yours.
          </p>
        {/if}
      {/if}

      {#if !isRunning && optimizedLines === null && hasChains}
        <label
          class="flex items-start gap-2 text-sm text-neutral-500 dark:text-neutral-400 cursor-pointer"
          for="optimize-chain-correction"
        >
          <input
            id="optimize-chain-correction"
            type="checkbox"
            bind:checked={chainCorrection}
            class={ui.checkbox}
          />
          <span>
            <span class="font-medium text-neutral-700 dark:text-neutral-300"
              >Include chain corner correction</span
            >
            <span class="block text-xs text-neutral-500 dark:text-neutral-400">
              On: the robot is timed handing over early and swinging wide at
              chained corners, and paths that skip the point two paths join at
              are penalized. Watch out for strange path behavior. <br /> Off: it is
              timed following each path exactly. Robots with a well tuned PID may
              find this more helpful.
            </span>
          </span>
        </label>
      {/if}

      {#if optimizationError}
        <div class="{ui.alert.warning} mt-2">
          <TriangleWarningIcon className="size-5 inline-block mr-2" />
          <strong>{optimizationError}</strong> Fix that, then run it again.
        </div>
      {:else if optimizationFailed}
        <div class="{ui.alert.danger} mb-4 flex items-start gap-2">
          <TriangleWarningIcon className="size-5 shrink-0 mt-0.5" />
          <span>
            <strong class="font-bold">Collision Avoidance Failed:</strong> The optimizer
            could not find a valid path because the best candidates still collide
            with obstacles. Try creating an initial path that avoids obstacles to
            guide the optimizer.
          </span>
        </div>
      {/if}

      {#if noImprovement && !isRunning && !optimizationError}
        <div class="{ui.alert.info} mb-4">
          <strong>No faster path found.</strong>
          {#if unusedGain >= 0.1}
            The best the optimizer found saves only {unusedGain.toFixed(1)} s, which
            isn't worth redrawing your path for, so it is left as it is.
          {:else}
            Your path is already about as fast as the optimizer can make it, so
            it is left as it is.
          {/if}
        </div>
      {/if}

      {#if !optimizationFailed && !optimizationError && sharpCornerCount > 0}
        <div class="{ui.alert.warning} mb-4 flex items-start gap-2">
          <TriangleWarningIcon className="size-5 shrink-0 mt-0.5" />
          <span>
            <strong class="font-bold"
              >Sharp chained {sharpCornerCount === 1
                ? "corner"
                : "corners"}:</strong
            >
            The robot is expected to swing wide. You can still apply this path. See
            Path Statistics and manually verify this path.
          </span>
        </div>
      {/if}

      {#if !optimizationFailed && !optimizationError && optimizedWithoutCorrection && optimizedLines}
        <div class="{ui.alert.info} mb-4">
          This path was optimized as if the robot follows each chained path
          exactly. Once applied, the simulation includes the corner correction,
          so its time and route can differ.
        </div>
      {/if}

      {#if isRunning}
        <div class="flex gap-2">
          <button disabled class="{ui.btn.secondary} flex-1">
            <SpinnerIcon
              className="size-4 animate-spin -ml-1 mr-2 text-white"
            />
            Optimizing...
          </button>
          <button
            onclick={stopOptimization}
            class={ui.btn.danger}
            disabled={isStopping}
          >
            {isStopping ? "Stopping..." : "Stop"}
          </button>
        </div>
      {:else if optimizedLines !== null}
        {#if optimizationError}
          <div class="flex gap-2">
            <button onclick={handleClose} class="{ui.btn.secondary} flex-1">
              Close
            </button>
            {#if errorPoint !== undefined}
              <button onclick={showErrorPoint} class="{ui.btn.primary} flex-1">
                Show on field
              </button>
            {/if}
          </div>
        {:else if optimizationFailed}
          <div class="flex gap-2">
            <button onclick={handleClose} class="{ui.btn.secondary} flex-1">
              Discard
            </button>
            <button
              onclick={startOptimization}
              class="{ui.btn.primary} flex-1"
              disabled={isRunning}
              title={isRunning
                ? "Optimization already running"
                : "Retry optimization with current path"}
              aria-label={isRunning
                ? "Optimization already running"
                : "Retry optimization with current path"}
            >
              Retry Optimization
            </button>
          </div>
        {:else if noImprovement}
          <div class="flex gap-2">
            <button onclick={handleClose} class="{ui.btn.secondary} flex-1">
              Close
            </button>
            <button
              onclick={startOptimization}
              class="{ui.btn.primary} flex-1"
              disabled={isRunning}
              title="Try again: the search is random, so another run can find something"
            >
              Try Again
            </button>
          </div>
        {:else}
          <div class="flex gap-2">
            <button onclick={handleClose} class="{ui.btn.secondary} flex-1">
              Discard
            </button>
            <button onclick={handleApply} class="{ui.btn.success} flex-1">
              Apply New Path
            </button>
          </div>
        {/if}
      {:else}
        <button onclick={startOptimization} class="{ui.btn.primary} w-full">
          <PlayIcon />
          Start Optimization
        </button>
      {/if}
    </div>
  {/if}
</div>
