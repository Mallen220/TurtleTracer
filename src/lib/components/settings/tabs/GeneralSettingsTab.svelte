<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { getElectronAPI } from "../../../../utils/platform";
  import { settingsEditor } from "../settingsEditor";
  import { triggerDownload } from "../../../../utils/file";
  import { fade } from "svelte/transition";
  import SettingsItem from "../../dialogs/SettingsItem.svelte";
  import type { Settings } from "../../../../types/index";
  import {
    showShortcuts,
    startTutorial,
    notification,
  } from "../../../../stores";
  import {
    saveSettings,
    mergeSettings,
  } from "../../../../utils/settingsPersistence";
  import { isBrowser } from "../../../../utils/platform";
  import { ui } from "../../../ui";

  interface Props {
    settings: Settings;
    searchQuery: string;
    isOpen: boolean;
  }

  let {
    settings = $bindable(),
    searchQuery,
    isOpen = $bindable(),
  }: Props = $props();

  const { set, resettable } = settingsEditor(
    () => settings,
    (next) => (settings = next),
  );

  let isCheckingForUpdates = $state(false);
  let isOnline = $state(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  async function handleCheckForUpdates() {
    const electronAPI = getElectronAPI();
    if (electronAPI && electronAPI.checkForUpdates) {
      isCheckingForUpdates = true;
      try {
        const result = await electronAPI.checkForUpdates();
        if (result.success) {
          if (result.updateAvailable) {
            isOpen = false;
            notification.set({
              message: "Update available — opening installer...",
              type: "info",
              timeout: 4000,
            });
          } else if (result.reason === "store") {
            notification.set({
              message: "Updates are managed by the Microsoft Store.",
              type: "info",
            });
          } else {
            notification.set({
              message: "You are on the newest version.",
              type: "success",
            });
          }
        } else {
          notification.set({
            message:
              "Failed to check for updates: " +
              (result.message || "Unknown error"),
            type: "error",
          });
        }
      } catch (e) {
        notification.set({
          message: "Failed to check for updates: " + (e as Error).message,
          type: "error",
        });
      } finally {
        isCheckingForUpdates = false;
      }
    } else {
      notification.set({
        message: "Update check not supported in this environment.",
        type: "warning",
      });
    }
  }

  async function handleExport() {
    try {
      triggerDownload(
        JSON.stringify(settings, null, 2),
        "application/json",
        "turtle-tracer-settings.json",
      );
      notification.set({
        message: "Settings exported",
        type: "success",
        timeout: 3000,
      });
    } catch (e) {
      notification.set({
        message: "Failed to export settings: " + (e as Error).message,
        type: "error",
      });
    }
  }

  async function handleImport(e: Event) {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        if (typeof event.target?.result === "string") {
          const json = JSON.parse(event.target.result);
          const rawSettings = json.settings || json;
          const merged = mergeSettings(rawSettings);
          settings = merged;
          await saveSettings(settings);
          notification.set({
            message: "Settings imported",
            type: "success",
            timeout: 3000,
          });
        }
      } catch (err) {
        notification.set({
          message: "Error importing settings: " + (err as Error).message,
          type: "error",
        });
      }
      target.value = "";
    };
    reader.readAsText(file);
  }
</script>

<svelte:window
  ononline={() => (isOnline = true)}
  onoffline={() => (isOnline = false)}
/>

<div class="section-container mb-8">
  {#if searchQuery}
    <h4 class="{ui.heading} mb-4 border-b pb-1">General</h4>
  {/if}

  <SettingsItem
    label="Autosave Mode"
    {...resettable("autosaveMode")}
    description="Choose when to automatically save the project"
    {searchQuery}
    layout="col"
    forId="autosave-mode"
  >
    <select
      id="autosave-mode"
      value={settings.autosaveMode}
      onchange={(e) =>
        set("autosaveMode", e.currentTarget.value as Settings["autosaveMode"])}
      class="{ui.input} w-full"
    >
      <option value="never">Never</option>
      <option value="time">Time Based</option>
      <option value="change">On Change</option>
      <option value="close">On Close</option>
    </select>
  </SettingsItem>

  {#if settings.autosaveMode === "time"}
    <div transition:fade>
      <SettingsItem
        label="Autosave Interval"
        {...resettable("autosaveInterval")}
        description={`Save every ${settings.autosaveInterval} minutes`}
        {searchQuery}
        layout="col"
        forId="autosave-interval"
      >
        <select
          id="autosave-interval"
          value={settings.autosaveInterval}
          onchange={(e) =>
            set("autosaveInterval", Number.parseInt(e.currentTarget.value))}
          class="{ui.input} w-full"
        >
          {#each [1, 5, 10, 15, 20, 40, 60] as interval}
            <option value={interval}>{interval} minutes</option>
          {/each}
        </select>
      </SettingsItem>
    </div>
  {/if}

  <SettingsItem
    label="Welcome Tutorial"
    description="Learn how to use the application"
    {searchQuery}
    layout="row"
  >
    <button
      onclick={() => {
        isOpen = false;
        startTutorial.set(true);
      }}
      class={ui.link}
    >
      Start Tutorial
    </button>
  </SettingsItem>

  {#if !isBrowser}
    <SettingsItem
      label="Software Update"
      description="Check for new versions of the application"
      {searchQuery}
      layout="row"
    >
      <button
        onclick={handleCheckForUpdates}
        disabled={isCheckingForUpdates}
        class={ui.btnSm.secondary}
      >
        {isCheckingForUpdates ? "Checking..." : "Check for Updates"}
      </button>
    </SettingsItem>

    <SettingsItem
      label="Check for updates automatically"
      description="Look for new versions of Turtle Tracer at launch and of TurtleTracerLib when a project opens. The app check takes effect on the next launch."
      {searchQuery}
      layout="row"
    >
      <input
        type="checkbox"
        checked={settings.autoCheckUpdates !== false}
        onchange={(e) => (settings.autoCheckUpdates = e.currentTarget.checked)}
        class={ui.checkbox}
      />
    </SettingsItem>
  {/if}

  {#if !(isBrowser && isOnline)}
    <SettingsItem
      label="Show Live Telemetry Tab"
      description="Toggle visibility of the live telemetry control tab"
      {searchQuery}
      layout="row"
    >
      <input
        type="checkbox"
        checked={settings.showTelemetryTab}
        onchange={(e) => (settings.showTelemetryTab = e.currentTarget.checked)}
        class={ui.checkbox}
      />
    </SettingsItem>
  {/if}

  <SettingsItem
    label="Keyboard Shortcuts"
    description="View and customize keyboard shortcuts"
    {searchQuery}
    layout="row"
  >
    <button onclick={() => showShortcuts.set(true)} class={ui.link}>
      Open Editor
    </button>
  </SettingsItem>

  {#if !isBrowser}
    <SettingsItem
      label="Git Integration"
      {...resettable("gitIntegration")}
      description="Show git status indicators for files"
      {searchQuery}
      layout="row"
    >
      <input
        type="checkbox"
        checked={settings.gitIntegration}
        onchange={(e) => (settings.gitIntegration = e.currentTarget.checked)}
        class={ui.checkbox}
      />
    </SettingsItem>
  {/if}

  <SettingsItem
    label="Transfer Settings"
    description="Export or import your settings configuration"
    {searchQuery}
    layout="row"
  >
    <div class="flex gap-2">
      <button
        onclick={handleExport}
        title="Export Settings"
        aria-label="Export Settings"
        class={ui.btnSm.secondary}
      >
        Export
      </button>
      <button
        onclick={() =>
          document.getElementById("settings-import-input")?.click()}
        title="Import Settings"
        class={ui.btnSm.secondary}
      >
        Import
      </button>
      <input
        type="file"
        id="settings-import-input"
        class="hidden"
        tabindex="-1"
        accept=".json"
        onchange={handleImport}
      />
    </div>
  </SettingsItem>
</div>
