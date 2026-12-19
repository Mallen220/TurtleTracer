<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { settingsEditor, type SettingsTabProps } from "../settingsEditor";
  import SettingsItem from "../../dialogs/SettingsItem.svelte";
  import type { Settings } from "../../../../types/index";
  import { BUILT_IN_THEMES } from "../../../../utils/builtInThemes";
  import { followRobotStore } from "../../../projectStore";
  import { ui } from "../../../ui";

  type Props = SettingsTabProps;

  let { settings = $bindable(), searchQuery }: Props = $props();

  const { set, resettable } = settingsEditor(
    () => settings,
    (next) => (settings = next),
  );
</script>

<div class="section-container mb-8">
  {#if searchQuery}
    <h4 class="{ui.heading} mb-4 border-b pb-1">Interface</h4>
  {/if}

  <SettingsItem
    label="Theme"
    {...resettable("theme")}
    description="Interface color scheme"
    {searchQuery}
    forId="theme-select"
  >
    <select
      id="theme-select"
      value={settings.theme}
      onchange={(e) => set("theme", e.currentTarget.value as Settings["theme"])}
      class="{ui.input} w-full"
    >
      <option value="auto">Auto (System Preference)</option>
      <option value="light">Light Mode</option>
      <option value="dark">Dark Mode</option>
      {#each BUILT_IN_THEMES as theme}
        <option value={theme.name}>{theme.name}</option>
      {/each}
    </select>
    <div class="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
      {#if settings.theme === "auto"}
        Current: {globalThis.matchMedia &&
        globalThis.matchMedia("(prefers-color-scheme: dark)").matches
          ? "Dark"
          : "Light"} (System)
      {:else}
        Current: {settings.theme}
      {/if}
    </div>
  </SettingsItem>

  <SettingsItem
    label="Program Font Size"
    {...resettable("programFontSize")}
    description="Adjust the scale of the user interface"
    {searchQuery}
    forId="program-font-size"
  >
    <div class="flex items-center gap-2">
      <input
        id="program-font-size"
        type="range"
        min="75"
        max="150"
        step="5"
        value={settings.programFontSize}
        oninput={(e) =>
          set("programFontSize", Number.parseInt(e.currentTarget.value))}
        class="flex-1 h-2 bg-neutral-200 dark:bg-neutral-700 rounded-md appearance-none cursor-pointer accent-emerald-600"
      />
      <span
        class="text-sm font-medium text-neutral-700 dark:text-neutral-300 min-w-[3rem] text-right"
      >
        {settings.programFontSize || 100}%
      </span>
    </div>
  </SettingsItem>

  <SettingsItem
    label="Robot Onion Layers"
    {...resettable("showOnionLayers")}
    description="Show robot body at intervals along the path"
    {searchQuery}
    layout="row"
  >
    <input
      type="checkbox"
      checked={settings.showOnionLayers}
      onchange={(e) => set("showOnionLayers", e.currentTarget.checked)}
      class={ui.checkbox}
    />
  </SettingsItem>

  {#if settings.showOnionLayers}
    <div
      class="pl-4 border-l-2 border-neutral-200 dark:border-neutral-700 ml-2 mt-2 mb-4"
    >
      <SettingsItem
        label="Show Only on Current Path"
        {...resettable("onionSkinCurrentPathOnly")}
        description="Only show onion layers for the selected path"
        {searchQuery}
        layout="row"
      >
        <input
          type="checkbox"
          checked={settings.onionSkinCurrentPathOnly}
          onchange={(e) =>
            set("onionSkinCurrentPathOnly", e.currentTarget.checked)}
          class={ui.checkbox}
        />
      </SettingsItem>

      <SettingsItem
        label="Onion Layer Spacing"
        {...resettable("onionLayerSpacing")}
        description="Distance in inches between each robot body trace"
        {searchQuery}
      >
        <div class="flex items-center gap-2">
          <input
            type="range"
            min="2"
            max="20"
            step="1"
            value={settings.onionLayerSpacing}
            oninput={(e) =>
              set(
                "onionLayerSpacing",
                Number.parseFloat(e.currentTarget.value) || 0,
              )}
            class="flex-1 h-2 bg-neutral-200 dark:bg-neutral-700 rounded-md appearance-none cursor-pointer accent-emerald-600"
          />
          <span
            class="text-sm font-medium text-neutral-700 dark:text-neutral-300 min-w-[3rem] text-right"
          >
            {settings.onionLayerSpacing || 6}"
          </span>
        </div>
      </SettingsItem>
    </div>
  {/if}

  <SettingsItem
    label="Smart Object Snapping"
    {...resettable("smartSnapping")}
    description="Snap points to align with other waypoints (Hold Alt/Option to invert)"
    {searchQuery}
    layout="row"
  >
    <input
      type="checkbox"
      checked={settings.smartSnapping}
      onchange={(e) => set("smartSnapping", e.currentTarget.checked)}
      class={ui.checkbox}
    />
  </SettingsItem>

  <SettingsItem
    label="Velocity Heatmap"
    {...resettable("showVelocityHeatmap")}
    description="Visualize robot speed along path (Green to Red)"
    {searchQuery}
    layout="row"
  >
    <input
      type="checkbox"
      checked={settings.showVelocityHeatmap}
      onchange={(e) => set("showVelocityHeatmap", e.currentTarget.checked)}
      class={ui.checkbox}
    />
  </SettingsItem>

  <SettingsItem
    label="Velocity Tooltips"
    {...resettable("showVelocityTooltip")}
    description="Show velocity and elapsed time on hover"
    {searchQuery}
    layout="row"
  >
    <input
      type="checkbox"
      checked={settings.showVelocityTooltip}
      onchange={(e) => set("showVelocityTooltip", e.currentTarget.checked)}
      class={ui.checkbox}
    />
  </SettingsItem>

  <SettingsItem
    label="Follow Robot"
    {...resettable("followRobot")}
    description="Automatically pan to keep robot centered during playback"
    {searchQuery}
    layout="row"
    forId="follow-robot"
  >
    <input
      id="follow-robot"
      type="checkbox"
      checked={settings.followRobot}
      onchange={(e) => {
        set("followRobot", e.currentTarget.checked);
        followRobotStore.set(e.currentTarget.checked);
      }}
      class={ui.checkbox}
    />
  </SettingsItem>
</div>
