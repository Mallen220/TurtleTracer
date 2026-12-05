<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { focusOnRequest } from "../../actions/focusOnRequest";
  import { makeId } from "../../../utils/nameGenerator";
  import { createTriangle } from "../../../utils";
  import { snapToGrid, gridSize } from "../../../stores";
  import { settingsStore, shapesStore } from "../../projectStore";
  import { toUser, toField } from "../../../utils/coordinates";
  import TrashIcon from "../icons/TrashIcon.svelte";
  import SaveIcon from "../icons/SaveIcon.svelte";
  import SectionHeader from "../common/SectionHeader.svelte";
  import EmptyState from "../common/EmptyState.svelte";
  import ColorPicker from "../tools/ColorPicker.svelte";
  import SaveNameDialog from "../dialogs/SaveNameDialog.svelte";
  import DeleteButtonWithConfirm from "../common/DeleteButtonWithConfirm.svelte";
  import type { Shape, ObstaclePreset } from "../../../types/index";
  import {
    ArrowDownTrayIcon,
    BoxIcon,
    ChevronRightIcon,
    EyeIcon,
    EyeSlashIcon,
    LockIcon,
    UnlockIcon,
    PlusIcon,
  } from "../icons";
  import { ui } from "../../ui";

  interface Props {
    shapes: Shape[];
    collapsedObstacles: boolean[];
    collapsed?: boolean;
    isActive?: boolean;
    recordChange: (action?: string) => void;
  }

  let {
    shapes = $bindable(),
    collapsedObstacles = $bindable(),
    collapsed = $bindable(false),
    isActive = true,
    recordChange,
  }: Props = $props();

  let selectedPresetId: string = $state("");
  let showSaveDialog = $state(false);

  let snapToGridTitle = $derived(
    $snapToGrid ? `Snapping to ${$gridSize} grid` : "No snapping",
  );

  function openSaveDialog() {
    if (shapes.length === 0) {
      // Should ideally use a toast, but this is a fallback
      return;
    }
    showSaveDialog = true;
  }

  function handleSavePreset(name: string) {
    const newPreset: ObstaclePreset = {
      id: makeId("preset"),
      name: name,
      shapes: $state.snapshot(shapes), // Deep copy
    };

    $settingsStore.obstaclePresets = [
      ...($settingsStore.obstaclePresets || []),
      newPreset,
    ];
    selectedPresetId = newPreset.id;
    recordChange?.("Save Obstacle Preset");
  }

  function loadPreset() {
    if (!selectedPresetId) return;
    const preset = ($settingsStore.obstaclePresets || []).find(
      (p) => p.id === selectedPresetId,
    );
    if (!preset) return;

    if (shapes.length > 0) {
      // Safe replacement check - ideally use a better dialog but standard confirm is robust
      if (!confirm("This will replace current obstacles. Continue?")) return;
    }

    shapes = $state.snapshot(preset.shapes); // Deep copy
    // Reset collapsed states
    collapsedObstacles = new Array(shapes.length).fill(false);
    recordChange?.("Load Obstacle Preset");
  }

  function deletePreset() {
    if (!selectedPresetId) return;
    if (!confirm("Are you sure you want to delete this preset?")) return;

    $settingsStore.obstaclePresets = (
      $settingsStore.obstaclePresets || []
    ).filter((p) => p.id !== selectedPresetId);
    selectedPresetId = "";
    recordChange?.("Delete Obstacle Preset");
  }

  function toggleObstacle(index: number) {
    collapsedObstacles[index] = !collapsedObstacles[index];
    collapsedObstacles = [...collapsedObstacles]; // Force reactivity
  }

  function addObstacle() {
    shapes = [...shapes, createTriangle(shapes.length)];
    // Add a new collapsed state for the new obstacle (default to expanded for better UX)
    collapsedObstacles = [...collapsedObstacles, false];
    // Expand the section if it was collapsed
    if (collapsed) collapsed = false;
    recordChange?.("Add Obstacle");
  }

  // React to external additions to shapes (e.g. from keybindings)
  $effect(() => {
    if (shapes.length > collapsedObstacles.length) {
      const diff = shapes.length - collapsedObstacles.length;
      // Default new externally added obstacles to expanded (false) so user can see them immediately
      collapsedObstacles = [...collapsedObstacles, ...Array(diff).fill(false)];
      // Force expand section if a new shape is added externally (e.g. shortcut)
      if (collapsed) collapsed = false;
    }
  });
</script>

{#snippet vertexInput(
  axis: "x" | "y",
  shape: Shape,
  vertex: Shape["vertices"][number],
  shapeIdx: number,
  vertexIdx: number,
)}
  {@const system = $settingsStore.coordinateSystem || "Pedro"}
  {@const ftc = system === "FTC"}
  <!-- In FTC, user X runs along the field's height and Y along its width. -->
  {@const extent =
    ((axis === "x") === ftc
      ? $settingsStore.fieldHeight
      : $settingsStore.fieldWidth) ?? 144}
  <div class="flex items-center gap-1">
    <span class="font-extralight text-xs text-neutral-500 dark:text-neutral-400"
      >{axis.toUpperCase()}</span
    >
    <input
      value={toUser(vertex, system)[axis]}
      oninput={(e) => {
        const val = Number.parseFloat(e.currentTarget.value);
        if (!Number.isNaN(val)) {
          const moved = toField(
            { ...toUser(vertex, system), [axis]: val },
            system,
          );
          vertex.x = moved.x;
          vertex.y = moved.y;
          shapes = [...shapes];
          shapesStore.set(shapes);
        }
      }}
      onblur={() => recordChange?.("Move Obstacle Vertex")}
      type="number"
      min={ftc ? -extent / 2 : 0}
      max={ftc ? extent / 2 : extent}
      step={$snapToGrid ? $gridSize : 0.1}
      title={snapToGridTitle}
      class="{ui.inputXs} pl-1.5 w-20 font-mono"
      disabled={shape.locked ?? false}
      use:focusOnRequest={{
        id: `obstacle-${shapeIdx}-${vertexIdx}`,
        field: axis,
        enabled: isActive,
      }}
    />
  </div>
{/snippet}

<div class="{ui.card} flex flex-col w-full overflow-hidden">
  <SectionHeader
    title="Obstacles"
    bind:collapsed
    count={shapes.length}
    onAdd={addObstacle}
  />

  {#if !collapsed}
    <!-- Preset Controls (Compact Toolbar) -->
    <div class="{ui.bar} p-2 flex flex-row gap-2 items-center">
      <div class="{ui.heading} shrink-0">Presets</div>
      <div class="flex-1 min-w-0">
        <select
          bind:value={selectedPresetId}
          aria-label="Obstacle preset"
          class="{ui.inputXs} w-full h-7"
        >
          <option value="">Select...</option>
          {#each $settingsStore.obstaclePresets || [] as preset}
            <option value={preset.id}>{preset.name}</option>
          {/each}
        </select>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center gap-1 shrink-0">
        <button
          onclick={loadPreset}
          disabled={!selectedPresetId}
          title="Load Selected Preset"
          aria-label="Load Selected Preset"
          class="{ui.iconBtnSm.neutral} h-7 w-7"
        >
          <!-- Download/Load Icon -->
          <ArrowDownTrayIcon className="size-4" />
        </button>

        <button
          onclick={openSaveDialog}
          disabled={shapes.length === 0}
          title="Save Current as Preset"
          aria-label="Save Current as Preset"
          class="{ui.iconBtnSm.neutral} h-7 w-7"
        >
          <SaveIcon className="size-4" />
        </button>

        <button
          onclick={deletePreset}
          disabled={!selectedPresetId}
          title="Delete Selected Preset"
          aria-label="Delete Selected Preset"
          class="{ui.iconBtnSm.danger} h-7 w-7"
        >
          <TrashIcon className="size-4" />
        </button>
      </div>
    </div>

    <SaveNameDialog
      bind:show={showSaveDialog}
      title="Save Obstacle Preset"
      prompt="Enter a name for this preset:"
      defaultName="My Preset"
      onSave={handleSavePreset}
      onCancel={() => (showSaveDialog = false)}
    />

    <div class="p-2 flex flex-col gap-2">
      {#if shapes.length === 0}
        <EmptyState
          title="No obstacles"
          description="Click + to add a new obstacle or keep-in zone."
          compact={true}
        >
          {#snippet icon()}
            <div>
              <BoxIcon
                className="size-6 text-neutral-500 dark:text-neutral-400"
              />
            </div>
          {/snippet}
        </EmptyState>
      {:else}
        {#each shapes as shape, shapeIdx}
          <div
            class="{ui.well} flex flex-col w-full justify-start items-start gap-1 p-2"
          >
            <div class="flex flex-row w-full justify-between items-center">
              <div class="flex flex-row items-center gap-2">
                <button
                  onclick={() => toggleObstacle(shapeIdx)}
                  class={ui.btn.ghost}
                  title="{collapsedObstacles[shapeIdx]
                    ? 'Expand'
                    : 'Collapse'} {shape.type === 'keep-in'
                    ? 'Keep-In'
                    : 'Obstacle'}"
                >
                  <ChevronRightIcon
                    className="size-4 transition-transform {collapsedObstacles[
                      shapeIdx
                    ]
                      ? 'rotate-0'
                      : 'rotate-90'}"
                    strokeWidth={2}
                  />
                  {shape.type === "keep-in" ? "Keep-In" : "Obstacle"}
                  {shapeIdx + 1}
                </button>

                <input
                  bind:value={shape.name}
                  placeholder="{shape.type === 'keep-in'
                    ? 'Keep-In'
                    : 'Obstacle'} {shapeIdx + 1}"
                  class="pl-1.5 rounded-md bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm font-medium h-7"
                  disabled={shape.locked ?? false}
                  onblur={() => {
                    shapes = [...shapes];
                    shapesStore.set(shapes);
                    recordChange?.("Rename Obstacle");
                  }}
                />

                <select
                  bind:value={shape.type}
                  class="{ui.inputXs} h-7"
                  aria-label="Obstacle type"
                  disabled={shape.locked ?? false}
                  onchange={() => {
                    shapes = [...shapes];
                    shapesStore.set(shapes);
                    recordChange?.("Change Obstacle Type");
                  }}
                >
                  <option value="obstacle">Obstacle</option>
                  <option value="keep-in">Keep-In</option>
                </select>

                <ColorPicker
                  bind:color={shape.color}
                  oninput={() => {
                    shapes = [...shapes];
                    shapesStore.set(shapes);
                  }}
                  onchange={() => {
                    shapes = [...shapes];
                    shapesStore.set(shapes);
                    recordChange?.("Change Obstacle Color");
                  }}
                  title="Change Obstacle Color"
                  disabled={shape.locked ?? false}
                />
              </div>

              <div class="flex flex-row gap-1">
                <button
                  title={shape.visible === false ? "Show Shape" : "Hide Shape"}
                  aria-label={shape.visible === false
                    ? "Show Shape"
                    : "Hide Shape"}
                  onclick={() => {
                    shapes[shapeIdx] = {
                      ...shapes[shapeIdx],
                      visible: !(shape.visible !== false),
                    };
                    shapes = [...shapes];
                    shapesStore.set(shapes);
                    recordChange?.(
                      shapes[shapeIdx].visible
                        ? "Show Obstacle"
                        : "Hide Obstacle",
                    );
                  }}
                  class={ui.iconBtnSm.neutral}
                >
                  {#if shape.visible !== false}
                    <EyeIcon className="size-4" strokeWidth={1.5} />
                  {:else}
                    <EyeSlashIcon
                      className="size-4 text-neutral-500 dark:text-neutral-400"
                      strokeWidth={1.5}
                    />
                  {/if}
                </button>
                <button
                  title={shape.locked ? "Unlock Obstacle" : "Lock Obstacle"}
                  aria-label={shape.locked
                    ? "Unlock Obstacle"
                    : "Lock Obstacle"}
                  aria-pressed={shape.locked ?? false}
                  onclick={() => {
                    shapes[shapeIdx] = {
                      ...shapes[shapeIdx],
                      locked: !(shape.locked ?? false),
                    };
                    shapes = [...shapes];
                    shapesStore.set(shapes);
                    recordChange?.(
                      shapes[shapeIdx].locked
                        ? "Lock Obstacle"
                        : "Unlock Obstacle",
                    );
                  }}
                  class={ui.iconBtnSm.neutral}
                >
                  {#if shape.locked}
                    <LockIcon
                      className="size-4 text-amber-600 dark:text-amber-400"
                    />
                  {:else}
                    <UnlockIcon className="size-4" strokeWidth={2} />
                  {/if}
                </button>
                <DeleteButtonWithConfirm
                  title="Remove Shape"
                  onclick={() => {
                    shapes.splice(shapeIdx, 1);
                    shapes = [...shapes];
                    shapesStore.set(shapes);
                    // Also remove the collapsed state for this obstacle
                    collapsedObstacles.splice(shapeIdx, 1);
                    collapsedObstacles = [...collapsedObstacles];
                    recordChange?.("Remove Obstacle");
                  }}
                  disabled={shape.locked ?? false}
                />
              </div>
            </div>

            {#if !collapsedObstacles[shapeIdx]}
              <div
                class="flex flex-col gap-2 w-full mt-2 pl-4 pr-1 border-l-2 border-neutral-200 dark:border-neutral-700"
              >
                <div class="flex flex-col gap-2">
                  {#each shape.vertices as vertex, vertexIdx}
                    <div
                      class="flex flex-row justify-start items-center gap-2 group"
                    >
                      <div
                        class="font-mono text-xs text-neutral-500 dark:text-neutral-400 w-4"
                      >
                        {vertexIdx + 1}
                      </div>
                      {@render vertexInput(
                        "x",
                        shape,
                        vertex,
                        shapeIdx,
                        vertexIdx,
                      )}
                      {@render vertexInput(
                        "y",
                        shape,
                        vertex,
                        shapeIdx,
                        vertexIdx,
                      )}
                      <div class="flex items-center gap-1 ml-auto">
                        <button
                          title="Add Vertex After"
                          aria-label="Add Vertex After"
                          class="text-neutral-500 dark:text-neutral-400 hover:text-emerald-500 transition-colors p-1"
                          onclick={() => {
                            // Duplicate current vertex for easier editing
                            const newVertex = { ...vertex };
                            shape.vertices.splice(vertexIdx + 1, 0, newVertex);
                            shape.vertices = shape.vertices;
                            shapes = [...shapes];
                            shapesStore.set(shapes);
                            recordChange?.("Add Obstacle Vertex");
                          }}
                          disabled={shape.locked ?? false}
                        >
                          <PlusIcon className="size-4" strokeWidth={2} />
                        </button>
                        {#if shape.vertices.length > 3}
                          <DeleteButtonWithConfirm
                            title="Remove Vertex"
                            onclick={() => {
                              shape.vertices.splice(vertexIdx, 1);
                              shape.vertices = shape.vertices;
                              shapes = [...shapes];
                              shapesStore.set(shapes);
                              recordChange?.("Remove Obstacle Vertex");
                            }}
                            disabled={shape.locked ?? false}
                          />
                        {/if}
                      </div>
                    </div>
                  {/each}
                </div>
              </div>
            {/if}
          </div>
        {/each}
      {/if}
    </div>
  {/if}
</div>
