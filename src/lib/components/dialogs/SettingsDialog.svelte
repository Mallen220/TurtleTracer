<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { askConfirm } from "../../../utils/confirm";
  import { modalFocus } from "../../actions/modalFocus";
  import { cubicInOut } from "svelte/easing";
  import {
    CloseIcon,
    SearchIcon,
    ArrowCircleIcon,
    TriangleWarningIcon,
    DotIcon,
    GithubIcon,
    DiscordIcon,
  } from "../icons/index";
  import { fade, fly } from "svelte/transition";
  import {
    resetSettings,
    saveSettings,
  } from "../../../utils/settingsPersistence";
  import { DEFAULT_SETTINGS } from "../../../config/defaults";
  import type { Settings } from "../../../types/index";
  import { settingsActiveTab } from "../../../stores";
  import { isBrowser } from "../../../utils/platform";
  import * as ICONS from "../icons";
  import GeneralSettingsTab from "../settings/tabs/GeneralSettingsTab.svelte";
  import RobotSettingsTab from "../settings/tabs/RobotSettingsTab.svelte";
  import MotionSettingsTab from "../settings/tabs/MotionSettingsTab.svelte";
  import FieldSettingsTab from "../settings/tabs/FieldSettingsTab.svelte";
  import InterfaceSettingsTab from "../settings/tabs/InterfaceSettingsTab.svelte";
  import SidebarSettingsTab from "../settings/tabs/SidebarSettingsTab.svelte";
  import CodeExportSettingsTab from "../settings/tabs/CodeExportSettingsTab.svelte";
  import AdvancedSettingsTab from "../settings/tabs/AdvancedSettingsTab.svelte";
  import AboutSettingsTab from "../settings/tabs/AboutSettingsTab.svelte";
  import packageJson from "../../../../package.json";
  import { ui } from "../../ui";

  interface Props {
    isOpen?: boolean;
    settings?: Settings;
  }

  let {
    isOpen = $bindable(false),
    settings = $bindable({ ...DEFAULT_SETTINGS }),
  }: Props = $props();

  type TabId =
    | "general"
    | "robot"
    | "motion"
    | "field"
    | "interface"
    | "code-export"
    | "sidebar"
    | "advanced"
    | "about";
  let activeTab: TabId = $state("general");
  let searchQuery = $state("");

  const appVersion = packageJson.version;

  let downloadCount: number | null = $state(null);

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && isOpen) {
      handleSave();
    }
  }

  const allTabs = [
    { id: "general", label: "General", iconComponent: ICONS.CogIcon },
    { id: "robot", label: "Robot", iconComponent: ICONS.ShowRobotIcon },
    { id: "motion", label: "Motion", iconComponent: ICONS.ZapIcon },
    { id: "field", label: "Field", iconComponent: ICONS.GridIcon },
    { id: "interface", label: "Interface", iconComponent: ICONS.PenIcon },
    {
      id: "sidebar",
      label: "Sidebar",
      iconComponent: ICONS.SidebarLeftIcon,
    },
    {
      id: "code-export",
      label: "Code Export",
      iconComponent: ICONS.CodeBracketSquareIcon,
    },
    // The id stays "advanced" so a saved tab choice still opens it.
    { id: "advanced", label: "Tools", iconComponent: ICONS.WrenchIcon },
    { id: "about", label: "About", iconComponent: ICONS.InfoIcon },
  ] as const;

  let tabs = $derived(
    isBrowser ? allTabs.filter((t) => t.id !== "code-export") : allTabs,
  );

  // Total installer downloads across all GitHub releases, shown in the
  // footer. Fetched the first time the dialog opens, not at app start.
  let downloadCountRequested = false;
  $effect(() => {
    // The download count is one more automatic GitHub request, so the same toggle stops it.
    if (
      isOpen &&
      settings.autoCheckUpdates !== false &&
      !downloadCountRequested
    ) {
      downloadCountRequested = true;
      fetchDownloadCount().then((count) => (downloadCount = count));
    }
  });

  interface Release {
    assets: { name: string; download_count?: number }[];
  }
  const INSTALLER = /\.(exe|dmg|deb|rpm|appimage|pkg|zip|tar\.gz)(?:\.|$)/;

  /** Null if any page failed, rather than showing a partial count. */
  async function fetchDownloadCount(): Promise<number | null> {
    let count = 0;
    try {
      for (let page = 1; ; page++) {
        const response = await fetch(
          `https://api.github.com/repos/Mallen220/TurtleTracer/releases?per_page=100&page=${page}`,
        );
        if (!response.ok) return null;
        const releases: Release[] = await response.json();
        if (releases.length === 0) return count;
        for (const asset of releases.flatMap((r) => r.assets)) {
          if (INSTALLER.test(asset.name.toLowerCase())) {
            count += asset.download_count || 0;
          }
        }
      }
    } catch (e) {
      console.error("Failed to fetch download count", e);
      return null;
    }
  }

  async function handleSave() {
    await saveSettings(settings);
    isOpen = false;
  }

  async function handleReset() {
    if (
      await askConfirm(
        "Reset all settings to defaults? This cannot be undone.",
        { confirmLabel: "Reset all", danger: true },
      )
    ) {
      // Don't send the user back through the onboarding tutorial.
      settings = {
        ...settings,
        ...(await resetSettings()),
        hasSeenOnboarding: true,
      };
      try {
        await saveSettings(settings);
      } catch (e) {
        console.warn("Failed to persist settings after reset", e);
      }
    }
  }

  $effect(() => {
    if (isOpen) {
      const savedTab = ($settingsActiveTab as TabId) || "general";
      if (isBrowser && savedTab === "code-export") {
        activeTab = "general";
      } else {
        activeTab = savedTab;
      }
    }
  });
  // Reset tab when closed so it's fresh on next open
  $effect(() => {
    if (!isOpen) {
      searchQuery = "";
    }
  });

  // Custom Item Form State

  // Map of icon name -> Svelte component, used both for the picker and for rendering persisted custom items
  // This includes all icons exported from the icons folder, plus a few friendly aliases.
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
  <div
    use:modalFocus
    onclick={(e) => {
      if (e.target === e.currentTarget) {
        handleSave();
      }
    }}
    onkeydown={(e) => {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target === e.currentTarget) handleSave();
      }
    }}
    tabindex="-1"
    transition:fade={{ duration: 300, easing: cubicInOut }}
    class="{ui.overlay} z-[1005]"
    role="dialog"
    aria-modal="true"
    aria-labelledby="settings-title"
  >
    <div
      transition:fly={{ duration: 300, easing: cubicInOut, y: 20 }}
      class="{ui.dialog} flex flex-col w-full max-w-4xl h-[85vh] overflow-hidden"
    >
      <div class="flex h-full">
        <div
          class="w-64 bg-neutral-50 dark:bg-neutral-950 border-r border-neutral-200 dark:border-neutral-700 flex flex-col"
        >
          <div class="p-4 border-b border-neutral-200 dark:border-neutral-700">
            <div class="flex items-center justify-between pr-1">
              <h2 id="settings-title" class="{ui.title} pl-1">Settings</h2>
              <div class="flex items-center gap-2">
                <a
                  href="https://discord.gg/chHSzS4ewF"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-neutral-500 hover:text-indigo-500 dark:text-neutral-400 dark:hover:text-indigo-400 transition-all duration-200 hover:scale-105 active:scale-95"
                  title="Join Discord Server"
                  aria-label="Join Discord Server"
                >
                  <DiscordIcon className="size-5" />
                </a>
                <a
                  href="https://github.com/Mallen220/TurtleTracer"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-all duration-200 hover:scale-105 active:scale-95"
                  title="View Source Repository"
                  aria-label="View Source Repository on GitHub"
                >
                  <GithubIcon className="size-5" />
                </a>
              </div>
            </div>
            <div
              class="flex items-center gap-2 mb-4 pl-1 text-xs font-medium text-neutral-500 dark:text-neutral-400"
            >
              <span>Version {appVersion}</span>
              {#if downloadCount}
                <DotIcon className="-mx-1 opacity-40 shrink-0" />
                <span>{downloadCount.toLocaleString()} Downloads</span>
              {/if}
            </div>

            <div class="relative">
              <input
                type="text"
                placeholder="Search settings..."
                bind:value={searchQuery}
                class="{ui.input} w-full pl-9 pr-3"
              />
              <SearchIcon
                className="size-4 absolute left-3 top-2.5 text-neutral-500 dark:text-neutral-400"
              />
            </div>
          </div>

          <nav class="flex-1 overflow-y-auto p-2 space-y-1">
            {#each tabs as tab}
              <button
                onclick={() => {
                  activeTab = tab.id;
                  searchQuery = "";
                }}
                class={ui.navItem(activeTab === tab.id && !searchQuery)}
              >
                <tab.iconComponent />
                {tab.label}
              </button>
            {/each}
          </nav>

          <div class="p-4 border-t border-neutral-200 dark:border-neutral-700">
            <button onclick={handleReset} class="{ui.btn.dangerSoft} w-full">
              <ArrowCircleIcon />
              Reset Defaults
            </button>
          </div>
        </div>

        <div
          class="flex-1 flex flex-col h-full min-w-0 bg-white dark:bg-neutral-900"
        >
          <div class="{ui.dialogHeader} sticky top-0 z-10 flex-wrap gap-2">
            <h3
              class="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
            >
              {#if searchQuery}
                Search Results
              {:else}
                {allTabs.find((t) => t.id === activeTab)?.label}
              {/if}
            </h3>
            <div class="flex gap-2 items-center">
              <button onclick={handleSave} class={ui.btn.primary}>
                Done
              </button>
              <button
                onclick={() => (isOpen = false)}
                aria-label="Close settings"
                title="Close settings"
                class={ui.iconBtnSm.neutral}
              >
                <CloseIcon className="size-5" />
              </button>
            </div>
          </div>

          <div
            class="flex-1 overflow-y-auto p-6 scroll-smooth"
            class:is-searching={!!searchQuery}
          >
            {#if !searchQuery && (activeTab === "robot" || activeTab === "motion")}
              <div class="{ui.alert.warning} mb-6 flex gap-3">
                <TriangleWarningIcon
                  className="size-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5"
                />
                <div class="text-sm text-amber-900 dark:text-amber-100">
                  <span class="font-semibold block mb-0.5"
                    >UI Settings Only</span
                  >
                  <span class="opacity-90"
                    >These settings only affect the visualizer interface. Make
                    sure your robot code matches these values.</span
                  >
                </div>
              </div>
            {/if}

            {#if activeTab === "general" || searchQuery}
              <GeneralSettingsTab bind:settings {searchQuery} bind:isOpen />
            {/if}

            {#if activeTab === "robot" || searchQuery}
              <RobotSettingsTab bind:settings {searchQuery} />
            {/if}

            {#if activeTab === "motion" || searchQuery}
              <MotionSettingsTab bind:settings {searchQuery} />
            {/if}

            {#if activeTab === "field" || searchQuery}
              <FieldSettingsTab bind:settings {searchQuery} />
            {/if}

            {#if activeTab === "interface" || searchQuery}
              <InterfaceSettingsTab bind:settings {searchQuery} />
            {/if}

            {#if activeTab === "sidebar" || searchQuery}
              <SidebarSettingsTab bind:settings {searchQuery} />
            {/if}

            {#if !isBrowser && (activeTab === "code-export" || searchQuery)}
              <CodeExportSettingsTab bind:settings {searchQuery} />
            {/if}

            {#if activeTab === "advanced" || searchQuery}
              <AdvancedSettingsTab bind:settings {searchQuery} />
            {/if}

            {#if activeTab === "about" || searchQuery}
              <AboutSettingsTab {searchQuery} />
            {/if}

            <p class="no-match text-sm text-neutral-600 dark:text-neutral-400">
              No settings match "{searchQuery}".
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .is-searching :global(.section-container:not(:has(.visible-setting))) {
    display: none;
  }
  /* Sub-headings would be left standing over nothing. */
  .is-searching :global(.section-container h4:not(:first-child)),
  .is-searching :global(details:not(:has(.visible-setting))) {
    display: none;
  }
  .no-match {
    display: none;
  }
  .is-searching:not(:has(:global(.visible-setting))) .no-match {
    display: block;
  }
</style>
