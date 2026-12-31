<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { askConfirm } from "../../../../utils/confirm";
  import { settingsEditor, type SettingsTabProps } from "../settingsEditor";
  import SettingsItem from "../../dialogs/SettingsItem.svelte";
  import {
    DEFAULT_SETTINGS,
    AVAILABLE_FIELD_MAPS,
  } from "../../../../config/defaults";
  import type { CustomFieldConfig, Settings } from "../../../../types/index";
  import { shapesStore } from "../../../projectStore";
  import { fieldZoom, fieldPan } from "../../../../stores";
  import * as ICONS from "../../icons";
  import CustomFieldWizard from "../../settings/CustomFieldWizard.svelte";
  import { ui } from "../../../ui";

  type Props = SettingsTabProps;

  let { settings = $bindable(), searchQuery }: Props = $props();

  const { set, resettable } = settingsEditor(
    () => settings,
    (next) => (settings = next),
  );

  let availableMaps = $derived([
    ...AVAILABLE_FIELD_MAPS,
    ...(settings.customMaps || []).map((m) => ({
      value: m.id,
      label: m.name || "Custom Field",
    })),
  ]);

  /** Changes the field size, stretching obstacles to match (except on custom maps). */
  function resizeField(width: number, height: number) {
    const oldWidth = settings.fieldWidth ?? 144;
    const oldHeight = settings.fieldHeight ?? 144;
    const isCustomMap = settings.customMaps?.some(
      (m) => m.id === settings.fieldMap,
    );
    if (!isCustomMap && oldWidth !== 0 && oldHeight !== 0) {
      const scaleX = width / oldWidth;
      const scaleY = height / oldHeight;
      shapesStore.update((shapes) =>
        shapes.map((shape) => ({
          ...shape,
          vertices: shape.vertices.map((v) => ({
            ...v,
            x: v.x * scaleX,
            y: v.y * scaleY,
          })),
        })),
      );
    }
    settings = { ...settings, fieldWidth: width, fieldHeight: height };
  }

  const MIN_FIELD_SIZE = 12;
  const MAX_FIELD_SIZE = 500;

  /** Applies a typed size once editing ends; a number outside the range goes back to what it was. */
  function commitSize(
    input: HTMLInputElement,
    key: "fieldWidth" | "fieldHeight",
    apply: (size: number) => void,
  ) {
    const size = Number.parseFloat(input.value);
    if (size >= MIN_FIELD_SIZE && size <= MAX_FIELD_SIZE) apply(size);
    else input.value = String(settings[key] ?? 144);
  }

  function resetFieldViewToDefault() {
    fieldZoom.set(1);
    fieldPan.set({ x: 0, y: 0 });
  }

  let isCustomFieldWizardOpen = $state(false);
  let editingCustomConfig: CustomFieldConfig | undefined = $state(undefined);

  function handleAddCustomMap() {
    editingCustomConfig = undefined;
    isCustomFieldWizardOpen = true;
  }

  function handleEditCustomMap(id: string) {
    editingCustomConfig = settings.customMaps?.find((m) => m.id === id);
    isCustomFieldWizardOpen = true;
  }

  async function handleDeleteCustomMap(id: string) {
    const ok = await askConfirm("Delete this custom field map?", {
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    settings = {
      ...settings,
      customMaps: settings.customMaps?.filter((m) => m.id !== id) ?? [],
      fieldMap:
        settings.fieldMap === id ? "centerstage.webp" : settings.fieldMap,
    };
  }

  function handleCustomFieldSave(newConfig: CustomFieldConfig) {
    const maps = settings.customMaps ?? [];
    const index = maps.findIndex((m) => m.id === newConfig.id);
    const customMaps =
      index === -1 ? [...maps, newConfig] : maps.with(index, newConfig);
    settings = { ...settings, customMaps, fieldMap: newConfig.id };
  }
</script>

<div class="section-container mb-8">
  {#if searchQuery}
    <h4 class="{ui.heading} mb-4 border-b pb-1">Field</h4>
  {/if}

  <SettingsItem
    label="Field Map"
    {...resettable("fieldMap")}
    description="Select the competition field"
    {searchQuery}
    forId="field-map-select"
  >
    <div class="flex gap-2">
      <select
        id="field-map-select"
        value={settings.fieldMap}
        onchange={(e) =>
          set("fieldMap", e.currentTarget.value as Settings["fieldMap"])}
        class="{ui.input} w-full"
      >
        {#each availableMaps as field}
          <option value={field.value}>{field.label}</option>
        {/each}
      </select>
      {#if settings.customMaps?.some((m) => m.id === settings.fieldMap)}
        <button
          title="Delete Custom Map"
          aria-label="Delete Custom Map"
          class={ui.iconBtn.danger}
          onclick={() => handleDeleteCustomMap(settings.fieldMap)}
        >
          <ICONS.TrashIcon className="size-5" />
        </button>
      {/if}
    </div>
    {#if settings.customMaps?.some((m) => m.id === settings.fieldMap)}
      <button
        class="{ui.btn.secondary} mt-2 w-full"
        onclick={() => handleEditCustomMap(settings.fieldMap)}
      >
        Edit Custom Map
      </button>
    {/if}
    <button
      class="{ui.btn.accentSoft} mt-2 w-full"
      onclick={handleAddCustomMap}
    >
      + Add Custom Field Map
    </button>
  </SettingsItem>

  <SettingsItem
    label="Field Orientation"
    {...resettable("fieldRotation")}
    description="Rotate the view of the field"
    {searchQuery}
  >
    <div class="grid grid-cols-4 gap-2">
      {#each [0, 90, 180, 270] as rotation}
        <button
          class={ui.choice(settings.fieldRotation === rotation)}
          onclick={() => set("fieldRotation", rotation)}
        >
          {rotation}°
        </button>
      {/each}
    </div>
  </SettingsItem>

  <SettingsItem
    label="Lock Field View"
    isModified={settings.lockFieldView !== DEFAULT_SETTINGS.lockFieldView}
    onReset={() => {
      set("lockFieldView", DEFAULT_SETTINGS.lockFieldView);
      resetFieldViewToDefault();
    }}
    description="Lock the field view to prevent panning and zooming"
    {searchQuery}
    layout="row"
    forId="lock-field-view"
  >
    <input
      type="checkbox"
      id="lock-field-view"
      checked={settings.lockFieldView}
      onchange={(e) => {
        set("lockFieldView", e.currentTarget.checked);
        resetFieldViewToDefault();
      }}
      class={ui.checkbox}
    />
  </SettingsItem>

  <SettingsItem
    label="Coordinate System"
    {...resettable("coordinateSystem")}
    description="Choose between standard Pedro Pathing (0-144) or FTC Center (±72)"
    {searchQuery}
    forId="coordinate-system-select"
  >
    <select
      id="coordinate-system-select"
      value={settings.coordinateSystem}
      onchange={(e) =>
        set(
          "coordinateSystem",
          e.currentTarget.value as Settings["coordinateSystem"],
        )}
      class="{ui.input} w-full"
    >
      <option value="Pedro">Pedro Pathing (0-144)</option>
      <option value="FTC">FTC Center (±72)</option>
    </select>
  </SettingsItem>

  <SettingsItem
    label="Visualizer Units"
    {...resettable("visualizerUnits")}
    description="Choose between Imperial (Inches) and Metric (cm) for the user interface"
    {searchQuery}
    forId="visualizer-units-select"
  >
    <select
      id="visualizer-units-select"
      value={settings.visualizerUnits}
      onchange={(e) =>
        set(
          "visualizerUnits",
          e.currentTarget.value as Settings["visualizerUnits"],
        )}
      class="{ui.input} w-full"
    >
      <option value="imperial">Imperial (Inches)</option>
      <option value="metric">Metric (cm)</option>
    </select>
  </SettingsItem>

  <SettingsItem
    label="Field Dimensions (inches)"
    isModified={settings.fieldWidth !== DEFAULT_SETTINGS.fieldWidth ||
      settings.fieldHeight !== DEFAULT_SETTINGS.fieldHeight}
    onReset={() =>
      resizeField(
        DEFAULT_SETTINGS.fieldWidth ?? 144,
        DEFAULT_SETTINGS.fieldHeight ?? 144,
      )}
    description="Set the physical dimensions of the field"
    {searchQuery}
    forId="field-dimensions"
  >
    <div class="flex items-center gap-2">
      <div class="flex flex-col flex-1">
        <label
          for="field-width"
          class="text-xs text-neutral-500 dark:text-neutral-400 mb-1"
          >Width (X)</label
        >
        <input
          id="field-width"
          type="number"
          min={MIN_FIELD_SIZE}
          max={MAX_FIELD_SIZE}
          value={settings.fieldWidth ?? 144}
          onchange={(e) =>
            commitSize(e.currentTarget, "fieldWidth", (w) =>
              resizeField(w, settings.fieldHeight ?? 144),
            )}
          class="{ui.input} w-full"
        />
      </div>
      <span class="text-neutral-500 dark:text-neutral-400 mt-4">×</span>
      <div class="flex flex-col flex-1">
        <label
          for="field-height"
          class="text-xs text-neutral-500 dark:text-neutral-400 mb-1"
          >Height (Y)</label
        >
        <input
          id="field-height"
          type="number"
          min={MIN_FIELD_SIZE}
          max={MAX_FIELD_SIZE}
          value={settings.fieldHeight ?? 144}
          onchange={(e) =>
            commitSize(e.currentTarget, "fieldHeight", (h) =>
              resizeField(settings.fieldWidth ?? 144, h),
            )}
          class="{ui.input} w-full"
        />
      </div>
    </div>
  </SettingsItem>
</div>
<CustomFieldWizard
  bind:isOpen={isCustomFieldWizardOpen}
  currentConfig={editingCustomConfig}
  onsave={handleCustomFieldSave}
  onclose={() => (isCustomFieldWizardOpen = false)}
/>
