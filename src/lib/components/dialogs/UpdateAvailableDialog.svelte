<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { modalFocus } from "../../actions/modalFocus";
  import { getElectronAPI, isMac, platform } from "../../../utils/platform";
  import { onMount } from "svelte";
  import { fade, scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  // alias the store import so that the variable name used throughout the
  // component remains `showUpdateAvailableDialog` and cannot be removed/renamed
  // by the bundler.
  import {
    showUpdateAvailableDialog as _showUpdateAvailableDialog,
    updateDataStore,
  } from "../../../stores";
  const showUpdateAvailableDialog = _showUpdateAvailableDialog;
  import MarkdownIt from "markdown-it";
  import DOMPurify from "dompurify";
  import { CloseIcon, DownloadIcon, MicrosoftStoreIcon } from "../icons";
  import LoadingSpinner from "../common/LoadingSpinner.svelte";
  import { ui } from "../../ui";

  interface Props {
    show?: boolean;
  }

  let { show = $bindable(false) }: Props = $props();

  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
  });

  let updateData: {
    version: string;
    releaseNotes: string;
    url: string;
  } | null = $state(null);

  let isWindows = $state(false);
  let isStore = $state(false);
  let releaseNotesHtml = $state("");
  let isLoadingNotes = $state(false);
  // Current installed app version (populated from preload in Electron)
  let currentVersion: string | null = $state(null);

  onMount(async () => {
    const api = getElectronAPI();
    if (api) {
      const userAgent = globalThis.navigator.userAgent;
      isWindows = userAgent.includes("Windows");

      if (api.isWindowsStore) {
        isStore = await api.isWindowsStore();
      }

      // Try to read the currently installed app version from the preload API
      if (api.getAppVersion) {
        try {
          const v = await api.getAppVersion();
          currentVersion = typeof v === "string" ? v : String(v || "");
        } catch (err) {
          console.warn("Failed to read app version from preload:", err);
        }
      }
    }
  });

  async function fetchReleaseNotes(version: string, fallbackNotes: string) {
    if (releaseNotesHtml && releaseNotesHtml.length > 0) return;

    isLoadingNotes = true;
    try {
      // Try to fetch from the raw GitHub URL
      // https://raw.githubusercontent.com/Mallen220/TurtleTracer/main/src/lib/components/whats-new/features/v{version}.md
      const response = await fetch(
        `https://raw.githubusercontent.com/Mallen220/TurtleTracer/main/src/lib/components/whats-new/features/v${version}.md`,
      );

      if (response.ok) {
        const text = await response.text();
        releaseNotesHtml = DOMPurify.sanitize(md.render(text));
      } else {
        throw new Error("Failed to fetch remote notes");
      }
    } catch (e) {
      console.warn("Failed to fetch detailed release notes, using fallback", e);
      // Fallback to the notes provided by the update check (usually GitHub Release body)
      releaseNotesHtml = DOMPurify.sanitize(
        md.render(fallbackNotes || "No release notes available."),
      );
    } finally {
      isLoadingNotes = false;
    }
  }

  function close() {
    showUpdateAvailableDialog.set(false);
  }

  function handleDownload() {
    const api = getElectronAPI();
    if (api && updateData) {
      if (api.downloadUpdate) {
        api.downloadUpdate(updateData.version);
      } else if (api.openExternal) {
        api.openExternal(updateData.url);
      }
    }
    close();
  }

  function handleSkip() {
    const api = getElectronAPI();
    if (api && updateData && api.skipUpdate) {
      api.skipUpdate(updateData.version);
    }
    close();
  }

  function handleSwitchToStore() {
    const api = getElectronAPI();
    if (api && api.openExternal) {
      api.openExternal(
        "https://apps.microsoft.com/store/detail/9NK0B4FDJ3ZW?cid=DevShareMCLPCS",
      );
    }
    close();
  }

  // Open the GitHub releases page for this release (keeps dialog open)
  function handleOpenReleases(): void {
    const api = getElectronAPI();
    if (api && api.openExternal && updateData?.url) {
      api.openExternal(updateData.url);
    } else if (updateData?.url) {
      window.open(updateData.url, "_blank", "noopener");
    }
  }
  $effect(() => {
    updateData = $updateDataStore;
  });
  // Fetch release notes when updateData changes or show becomes true
  $effect(() => {
    if (show && updateData) {
      fetchReleaseNotes(updateData.version, updateData.releaseNotes);
    }
  });
</script>

{#if show && updateData}
  <div
    use:modalFocus
    class="{ui.overlay} z-[1100]"
    transition:fade={{ duration: 200 }}
  >
    <div
      class="{ui.dialog} relative w-full max-w-[520px] overflow-hidden"
      transition:scale={{
        start: 0.95,
        duration: 300,
        easing: cubicOut,
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-title"
    >
      <button
        title="Close"
        onclick={close}
        class="{ui.iconBtn.neutral} absolute top-4 right-4 z-10"
        aria-label="Close"
      >
        <CloseIcon className="size-5" />
      </button>

      <div class="relative p-8 flex flex-col gap-6">
        <div class="text-center space-y-2">
          <h2
            id="update-title"
            class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight"
          >
            New Version Available
          </h2>
          <p class="text-neutral-500 dark:text-neutral-400">
            Version <span
              class="font-semibold text-emerald-700 dark:text-emerald-400"
              >{updateData.version}</span
            > is ready for you.
          </p>
        </div>

        {#if isWindows && !isStore}
          <div class="{ui.alert.info} flex items-start gap-3">
            <MicrosoftStoreIcon className="size-5 shrink-0" />
            <div>
              <h3 class="font-semibold">Want automatic updates?</h3>
              <p class="text-xs mt-1 leading-relaxed">
                The Microsoft Store version updates itself.
              </p>
              <button
                onclick={handleSwitchToStore}
                class="{ui.link} mt-2 text-xs font-semibold"
              >
                Get it from the Microsoft Store
              </button>
            </div>
          </div>
        {/if}

        <div class="space-y-3">
          <div
            class="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100"
          >
            Release Notes
          </div>
          <div
            class="bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700 rounded-md p-4 max-h-40 overflow-y-auto custom-scrollbar"
          >
            {#if isLoadingNotes}
              <div class="flex items-center justify-center h-20">
                <LoadingSpinner text="Loading highlights..." />
              </div>
            {:else}
              <div class="prose prose-sm dark:prose-invert max-w-none">
                <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                {@html releaseNotesHtml}
              </div>
            {/if}
          </div>
        </div>

        <div class="flex flex-col gap-3 pt-2">
          <button onclick={handleDownload} class="{ui.btn.primary} w-full">
            <DownloadIcon />
            Download & Install
          </button>
          {#if platform() === "darwin" || platform() === "linux" || isMac}
            <p class="text-xs text-neutral-600 dark:text-neutral-400">
              This opens a Terminal window that downloads and runs the install
              script from GitHub.
            </p>
          {/if}

          <div class="flex justify-between items-center gap-3 px-1">
            <div class="flex items-center gap-2">
              <button
                onclick={handleSkip}
                title="Skip this version"
                aria-label="Skip this version"
                class={ui.btn.secondary}
              >
                Skip this version
              </button>

              <button
                onclick={handleOpenReleases}
                title="Open releases page"
                aria-label="Open releases page"
                class={ui.btn.secondary}
              >
                Open Releases Page
              </button>
            </div>

            <button
              onclick={close}
              title="Remind me later"
              aria-label="Remind me later"
              class={ui.btn.secondary}
            >
              Remind me later
            </button>
          </div>
        </div>

        {#if currentVersion}
          <div
            class="mt-3 text-center text-xs text-neutral-500 dark:text-neutral-400"
          >
            Current version: <span
              class="font-mono text-xs text-neutral-700 dark:text-neutral-300"
              >{currentVersion}</span
            >
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style lang="postcss">
  /* Prose Overrides for Compact View */
  :global(.prose h1) {
    @apply text-lg font-bold mb-2 mt-4 first:mt-0;
  }
  :global(.prose h2) {
    @apply text-base font-bold mb-2 mt-3;
  }
  :global(.prose h3) {
    @apply text-sm font-bold mb-1 mt-2;
  }
  :global(.prose p) {
    @apply mb-2 leading-relaxed text-sm text-neutral-600;
  }
  :global(.dark) :global(.prose p) {
    @apply text-neutral-300;
  }
  :global(.prose ul) {
    @apply list-disc list-outside ml-4 mb-2;
  }
  :global(.prose li) {
    @apply mb-0.5 text-sm text-neutral-600;
  }
  :global(.dark) :global(.prose li) {
    @apply text-neutral-300;
  }
  :global(.prose strong) {
    @apply font-bold text-neutral-900;
  }
  :global(.dark) :global(.prose strong) {
    @apply text-neutral-100;
  }
</style>
