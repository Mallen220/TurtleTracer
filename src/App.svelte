<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { askConfirm } from "./utils/confirm";
  import { onDestroy, onMount, untrack } from "svelte";
  import { get } from "svelte/store";
  import debounce from "lodash/debounce";

  import ControlTab from "./lib/ControlTab.svelte";
  import Navbar from "./lib/Navbar.svelte";
  import LeftSidebar from "./lib/components/LeftSidebar.svelte";
  import FieldRenderer from "./lib/components/FieldRenderer.svelte";
  import KeyboardShortcuts from "./lib/components/KeyboardShortcuts.svelte";
  import FileDropZone from "./lib/components/FileDropZone.svelte";
  import ConfirmDialog from "./lib/components/dialogs/ConfirmDialog.svelte";
  import ResizeHandle from "./lib/components/ResizeHandle.svelte";
  import StoreDialogs from "./lib/components/StoreDialogs.svelte";
  import UnsavedChangesGuard from "./lib/components/UnsavedChangesGuard.svelte";
  import ExportGifDialog from "./lib/components/dialogs/ExportGifDialog.svelte";
  import ExportImageDialog from "./lib/components/dialogs/ExportImageDialog.svelte";
  import PathStatisticsDialog from "./lib/components/dialogs/PathStatisticsDialog.svelte";
  import NotificationToast from "./lib/components/NotificationToast.svelte";
  import OnboardingTutorial from "./lib/components/OnboardingTutorial.svelte";
  import ProjectFolderDialog from "./lib/components/dialogs/ProjectFolderDialog.svelte";
  import WhatsNewDialog from "./lib/components/whats-new/WhatsNewDialog.svelte";
  import ExportCodeDialog from "./lib/components/dialogs/ExportCodeDialog.svelte";
  import StrategySheetPreview from "./lib/components/dialogs/StrategySheetPreview.svelte";
  import FeedbackDialog from "./lib/components/dialogs/FeedbackDialog.svelte";
  import RatingDialog from "./lib/components/dialogs/RatingDialog.svelte";

  import {
    currentFilePath,
    isUnsaved,
    showSettings,
    isPresentationMode,
    showWhatsNew,
    showExportGif,
    showExportImage,
    showStrategySheet,
    showShortcuts,
    startTutorial,
    exportDialogState,
    exportSwap,
    exportCycle,
    selectedPointId,
    selectedLineId,
    showFileManager,
    fileManagerNewFileMode,
    currentDirectoryStore,
    showUpdateAvailableDialog,
    updateDataStore,
    gitStatusStore,
    notification,
  } from "./stores";

  import {
    startPointStore,
    linesStore,
    shapesStore,
    sequenceStore,
    settingsStore,
    percentStore,
    playingStore,
    loopAnimationStore,
    playbackSpeedStore,
    robotXYStore,
    robotHeadingStore,
    ensureSequenceConsistency,
    macrosStore,
    refreshMacros,
    loadMacro,
    resetProject,
    scaleShapesToField,
    projectOpened,
  } from "./lib/projectStore";

  import { FieldLayout } from "./lib/fieldLayout.svelte";
  import { Playback } from "./lib/playback.svelte";
  import { recordUsageTime, startUsageTracking } from "./lib/usageTracking";
  import { registerCoreUI } from "./lib/coreRegistrations";
  import { applyTheme, applyFontSize } from "./lib/appearance";
  import { loadSettings, saveSettings } from "./utils/settingsPersistence";
  import { createHistory, type AppState } from "./utils/history";
  import { advanceExportCycle, endExportSwap } from "./utils/exportFromFile";
  import BatchProgressDialog from "./lib/components/dialogs/BatchProgressDialog.svelte";
  import {
    chooseSaveFolder,
    saveProject,
    saveFileAs,
    handleExternalFileOpen,
    autoExportAfterChange,
  } from "./utils/fileHandlers";
  import { splitPathAtPercent } from "./utils/pathEditing";
  import {
    applySpeedFix,
    type SpeedFix,
  } from "./utils/timeCalculator/fixSearch";
  import { scanEventsInDirectory } from "./utils/eventScanner";
  import { checkLibraryVersion } from "./utils/libraryVersionChecker";
  import { refreshRobotProject, robotProject } from "./lib/robotProject";
  import { projectSuggestions } from "./utils/robotProject";
  import {
    resolvePedroConstants,
    setPedroConstants,
  } from "./lib/exporters/pedroConstants";
  import { trackMicrosoftStoreInstall } from "./utils/msStoreTracking";
  import { isBrowser, getElectronAPI } from "./utils/platform";
  import { isGitHubPath } from "./utils/github/paths";
  import { describeUncommitted, githubRepos } from "./utils/github/repos";
  import { loadDesktopToken } from "./utils/github/token";
  import { followedJava, confirmFollowedJavaEdit } from "./lib/javaFollow";
  import { firePotatoConfetti } from "./utils/potatoTheme";
  import { DEFAULT_ROBOT_LENGTH, DEFAULT_ROBOT_WIDTH } from "./config";
  import type { Line } from "./types/index";
  import pkg from "../package.json";

  // Register built-in actions and exporters
  registerCoreUI();

  const electronAPI = getElectronAPI();

  const layout = new FieldLayout(() => $isPresentationMode);
  const playback = new Playback();

  let settings = $derived($settingsStore);
  let robotLength = $derived(settings?.rLength || DEFAULT_ROBOT_LENGTH);
  let robotWidth = $derived(settings?.rWidth || DEFAULT_ROBOT_WIDTH);

  // --- Project state and history ---
  const history = createHistory();
  const { canUndoStore, canRedoStore } = history;
  let canUndo = $derived($canUndoStore);
  let canRedo = $derived($canRedoStore);

  /** Set once startup has finished, so loading the project doesn't count as an edit. */
  let isLoaded = $state(false);
  /** The project as last saved, to tell whether undo/redo brought it back to a saved state. */
  let lastSavedState = "";
  /** Shorter versions of the path shown while previewing an optimisation. */
  let previewOptimizedLines = $state<Line[] | null>(null);

  function getAppState(): AppState {
    return {
      startPoint: get(startPointStore),
      lines: get(linesStore),
      shapes: get(shapesStore),
      sequence: get(sequenceStore),
      settings: get(settingsStore),
    };
  }

  function getCurrentState(): string {
    return JSON.stringify(getAppState());
  }

  /** Call after every edit: records it for undo and handles autosave and auto-export. */
  async function recordChange(description: string = "Change") {
    ensureSequenceConsistency();
    refreshMacros();
    previewOptimizedLines = null;
    history.record(getAppState(), description);
    if (!isLoaded) return;

    isUnsaved.set(true);
    playback.seek(0);

    const path = get(currentFilePath);
    if (!path) return;

    if (settings?.autosaveMode === "change") {
      saveProject({ quiet: true }).then(fetchGitStatus);
    }
    if (settings?.autoExportCode) {
      // Fire and forget; the UI doesn't wait for the export.
      autoExportAfterChange(path).catch((e) => {
        console.error("Auto-export during change failed", e);
      });
    }
  }

  function restoreHistoryState(state: AppState) {
    startPointStore.set(state.startPoint);
    linesStore.set(state.lines);
    shapesStore.set(state.shapes);
    sequenceStore.set(state.sequence);

    // Undoing a reset can bring back macros that are no longer loaded.
    const loadedMacros = get(macrosStore);
    for (const item of state.sequence ?? []) {
      if (item.kind === "macro" && !loadedMacros.has(item.filePath)) {
        loadMacro(item.filePath);
      }
    }

    // Onion layer visibility is a view preference, so undo/redo leave it alone.
    const showOnion = get(settingsStore).showOnionLayers;
    settingsStore.set({
      ...state.settings,
      showOnionLayers:
        typeof showOnion === "boolean"
          ? showOnion
          : state.settings?.showOnionLayers,
    });

    isUnsaved.set(getCurrentState() !== lastSavedState);
  }

  // A Java file being followed can't be changed here; its editor has the
  // history.
  function undoAction() {
    if (get(followedJava)) return;
    const prev = history.undo();
    if (prev) restoreHistoryState(prev);
  }

  function redoAction() {
    if (get(followedJava)) return;
    const next = history.redo();
    if (next) restoreHistoryState(next);
  }

  function restoreAction(id: string) {
    if (get(followedJava)) return;
    const state = history.restore(id);
    if (state) restoreHistoryState(state);
  }

  // Hide the control panel while following a Java file, and put it back how it was after.
  let wasFollowingJava = false;
  let sidebarBeforeFollow = true;
  $effect(() => {
    const isFollowing = !!$followedJava;
    if (isFollowing && !wasFollowingJava) {
      sidebarBeforeFollow = untrack(() => layout.showSidebar);
      layout.showSidebar = false;
    } else if (!isFollowing && wasFollowingJava) {
      layout.showSidebar = sidebarBeforeFollow;
    }
    wasFollowingJava = isFollowing;
  });

  // Undo must never carry one file's contents into another.
  let openedCount = get(projectOpened);
  onDestroy(
    projectOpened.subscribe((count) => {
      if (count === openedCount) return;
      openedCount = count;
      previewOptimizedLines = null;
      history.clear();
      history.record(getAppState(), "Load Project");
      lastSavedState = getCurrentState();
      isUnsaved.set(false);
      playback.seek(0);
    }),
  );

  // --- Saving, resetting and closing ---
  let unsavedGuard: UnsavedChangesGuard | undefined = $state();

  async function handleSaveProject() {
    if (get(currentFilePath)) {
      saveProject().then(fetchGitStatus);
      return;
    }

    if (!(await chooseSaveFolder())) return;
    showFileManager.set(true);
    fileManagerNewFileMode.set(true);
  }

  function handleResetProject() {
    unsavedGuard?.requestReset();
  }

  function performReset() {
    resetProject();
    // A new project isn't saved anywhere yet.
    currentFilePath.set(null);

    recordChange("New Project");
    lastSavedState = getCurrentState();
    isUnsaved.set(false);
  }

  function performAutosave() {
    if (get(currentFilePath) && get(isUnsaved)) {
      saveProject({ quiet: true });
    }
  }

  // Desktop builds ask about unsaved changes through the main process
  // (see handleAppCloseRequested); this covers running in a browser.
  function handleBeforeUnload(e: BeforeUnloadEvent) {
    if (!isBrowser) return;
    // Edits not committed to GitHub are kept, but browsers can clear what
    // a site stores, so leaving without committing gets the same warning.
    if (get(isUnsaved) || describeUncommitted(get(githubRepos.summaries))) {
      e.preventDefault();
      e.returnValue = "";
    }
  }

  async function handleAppCloseRequested() {
    // Closing mid-export must see the real project, not the borrowed file.
    endExportSwap();
    try {
      await recordUsageTime();
    } catch (e) {
      console.error("Failed to save usage time", e);
    }

    const uncommitted = describeUncommitted(get(githubRepos.summaries));
    if (
      uncommitted &&
      !(await askConfirm(
        `You have ${uncommitted} that aren't committed to GitHub yet. They're kept on this computer, but your team won't see them until you commit. Close anyway?`,
        { confirmLabel: "Close anyway" },
      ))
    ) {
      return;
    }

    const unsaved = get(isUnsaved);

    // With "save on close", a project that has a file is saved silently.
    // A new, never-saved project still gets the prompt.
    if (settings?.autosaveMode === "close" && unsaved && get(currentFilePath)) {
      await saveProject();
      electronAPI?.sendCloseApproved?.();
    } else if (unsaved) {
      unsavedGuard?.requestClose();
    } else {
      electronAPI?.sendCloseApproved?.();
    }
  }

  // Time-based autosave
  $effect(() => {
    if (settings?.autosaveMode !== "time" || !settings.autosaveInterval) return;
    const id = setInterval(performAutosave, settings.autosaveInterval * 60_000);
    return () => clearInterval(id);
  });

  // --- Git status and library version ---
  async function fetchGitStatus() {
    const dir = get(currentDirectoryStore);
    // Repositories opened from GitHub always show what's been edited.
    if (!dir || !(get(settingsStore).gitIntegration || isGitHubPath(dir))) {
      return;
    }
    if (!electronAPI?.gitStatus) return;
    try {
      gitStatusStore.set(await electronAPI.gitStatus(dir));
    } catch (e) {
      console.warn("Failed to check git status", e);
    }
  }

  // Refresh git status when the folder, open file or git setting changes.
  $effect(() => {
    void [
      $currentDirectoryStore,
      $currentFilePath,
      $settingsStore.gitIntegration,
    ];
    fetchGitStatus();
  });

  // A boolean, so the effect below doesn't re-run (and re-notify) on every settings change.
  let autoCheckUpdates = $derived($settingsStore.autoCheckUpdates !== false);

  $effect(() => {
    if ($currentDirectoryStore && autoCheckUpdates) {
      checkLibraryVersion(
        $currentDirectoryStore,
        electronAPI,
        notification.set,
      );
    }
  });

  // What the team's robot project says: read again when the folder changes,
  // and when the app comes back into focus, as the team may have changed it.
  $effect(() => {
    refreshRobotProject($currentDirectoryStore);
  });
  onMount(() => {
    const onFocus = () => refreshRobotProject(get(currentDirectoryStore));
    globalThis.addEventListener?.("focus", onFocus);
    return () => globalThis.removeEventListener?.("focus", onFocus);
  });

  // Exported code names the team's own Pedro constants class.
  $effect(() => {
    setPedroConstants(
      resolvePedroConstants(
        {
          qualifiedName: $settingsStore.pedroConstantsClass,
          followerFactory: $settingsStore.pedroFollowerFactory,
        },
        $robotProject?.constants ?? null,
      ),
    );
  });

  // Settings the robot project disagrees with: offered once each.
  const offeredProjectSettings = new Set<string>();
  $effect(() => {
    const project = $robotProject;
    const fresh = projectSuggestions(project, $settingsStore).filter(
      (s) => !offeredProjectSettings.has(`${project!.root}|${s.id}|${s.found}`),
    );
    if (fresh.length === 0) return;
    for (const s of fresh) {
      offeredProjectSettings.add(`${project!.root}|${s.id}|${s.found}`);
    }
    notification.set({
      message: `Your robot project doesn't match your settings for: ${fresh
        .map((s) => s.label)
        .join(", ")}.`,
      type: "info",
      timeout: 15000,
      actionLabel: "Use the project's",
      action: () => {
        settingsStore.update((current) => ({
          ...current,
          ...Object.assign({}, ...fresh.map((s) => s.patch)),
        }));
        recordChange("Use settings from the robot project");
      },
    });
  });

  // --- Startup ---

  onMount(() => {
    trackMicrosoftStoreInstall();

    electronAPI?.onUpdateAvailable?.((data: any) => {
      updateDataStore.set(data);
      showUpdateAvailableDialog.set(true);
    });

    electronAPI?.onStoreUpdateAvailable?.((data: any) => {
      notification.set({
        message: `Update ${data.version} is available in the Microsoft Store.`,
        type: "info",
        timeout: 0,
        actionLabel: "Open Store",
        action: () =>
          electronAPI.openExternal?.(
            "https://apps.microsoft.com/store/detail/9NK0B4FDJ3ZW?cid=DevShareMCLPCS",
          ),
      });
    });

    startUp();
    return startUsageTracking();
  });

  async function startUp() {
    void loadDesktopToken();

    const savedSettings = await loadSettings();
    settingsStore.set({ ...savedSettings });
    shapesStore.update((shapes) => scaleShapesToField(shapes, savedSettings));

    // Give the stores a moment to settle before treating the project as loaded.
    setTimeout(finishStartup, 500);

    if (electronAPI) connectToElectron();
    // An older settings file has no value, which means on.
    if (savedSettings.autoCheckUpdates !== false) {
      electronAPI?.checkForUpdatesAtStartup?.();
    }
  }

  async function finishStartup() {
    // Recorded before isLoaded is set, so it doesn't mark the project unsaved.
    recordChange("Initial State");
    isLoaded = true;
    lastSavedState = getCurrentState();

    try {
      ensureSequenceConsistency();
    } catch (err) {
      console.warn("ensureSequenceConsistency failed", err);
    }

    await loadSavedProjectFolder();

    const { lastSeenVersion, hasSeenOnboarding } = get(settingsStore);
    if (lastSeenVersion !== pkg.version && hasSeenOnboarding) {
      showWhatsNew.set(true);
    }

    fadeOutLoadingScreen();
  }

  /** Loads the saved project folder, if the user has chosen one. */
  async function loadSavedProjectFolder() {
    if (!electronAPI?.getSavedDirectory) return;
    try {
      const dir = await electronAPI.getSavedDirectory();
      if (!dir || dir.trim() === "") return;
      currentDirectoryStore.set(dir);
      void scanEventsInDirectory(dir);
    } catch (e) {
      console.warn("Failed to check saved directory", e);
    }
  }

  function fadeOutLoadingScreen() {
    const loader = document.getElementById("loading-screen");
    if (!loader) return;
    loader.style.opacity = "0";
    setTimeout(() => loader.remove(), 500);
  }

  /** Listens for events from the desktop app's main process. */
  function connectToElectron() {
    if (!electronAPI) return;

    // Listen for external file opens BEFORE signaling ready
    electronAPI.onOpenFilePath?.(async (filePath) => {
      await handleExternalFileOpen(filePath);
    });
    electronAPI.rendererReady?.();
    electronAPI.onAppCloseRequested?.(handleAppCloseRequested);
    electronAPI.onMenuAction?.(handleMenuAction);
  }

  /** Menu clicks. Keyboard shortcuts are handled in KeyboardShortcuts. */
  function handleMenuAction(action: string) {
    switch (action) {
      case "save-project":
        handleSaveProject();
        break;
      case "save-as":
        saveFileAs();
        break;
      case "open-file":
        document.getElementById("file-upload")?.click();
        break;
      case "export-gif":
        showExportGif.set(true);
        break;
      case "export-image":
        showExportImage.set(true);
        break;
      case "export-pp":
        // The JSON format is the .turt project file.
        exportDialogState.set({ isOpen: true, format: "json" });
        break;
      case "export-java":
      case "export-kotlin":
        settingsStore.update((s) => ({
          ...s,
          codeLanguage: action === "export-kotlin" ? "kotlin" : "java",
        }));
        exportDialogState.set({ isOpen: true, format: "java" });
        break;
      case "export-strategy-sheet":
        showStrategySheet.set(true);
        break;
      case "start-tutorial":
        startTutorial.set(true);
        break;
      case "whats-new":
        showWhatsNew.set(true);
        break;
      case "export-points":
        exportDialogState.set({ isOpen: true, format: "points" });
        break;
      case "export-sequential":
        exportDialogState.set({ isOpen: true, format: "sequential" });
        break;
      case "undo":
        if (canUndo) undoAction();
        break;
      case "redo":
        if (canRedo) redoAction();
        break;
      case "open-settings":
        showSettings.set(true);
        break;
      case "open-shortcuts":
        showShortcuts.set(true);
        break;
    }
  }

  // --- Appearance and settings persistence ---
  const debouncedSaveSettings = debounce(saveSettings, 1000);

  $effect(() => {
    if (settings) debouncedSaveSettings(settings);
  });

  $effect(() => {
    if (!settings) return;
    applyTheme(settings);
    applyFontSize(settings);
  });

  function closeWhatsNew() {
    showWhatsNew.set(false);
    // Saved by the debounced settings save.
    settingsStore.update((s) => ({ ...s, lastSeenVersion: pkg.version }));
  }

  // --- Field, control tab and dialogs ---
  let activeControlTab: "path" | "field" | "table" = $state("path");
  let controlTabRef: any = $state(null);
  let statsOpen = $state(false);
  // The field renderer's Two.js instance is needed by the export dialogs.
  let fieldRenderer: FieldRenderer | undefined = $state();
  let exportDialog: ExportCodeDialog | undefined = $state();
  let exportCodeOpen = $state(false);

  // An export started from a file in the file manager swaps that file in.
  // Put the open project back once the export dialog has been shown and closed.
  let exportShown = false;
  $effect(() => {
    if (!$exportSwap) exportShown = false;
    else if (
      $showExportGif ||
      $showExportImage ||
      $showStrategySheet ||
      exportCodeOpen
    )
      exportShown = true;
    else if (exportShown) {
      exportShown = false;
      // Several files: closing a dialog (Next, X, Escape) moves on to the next.
      if ($exportCycle) advanceExportCycle();
      else endExportSwap();
    }
  });

  $effect(() => {
    if (!layout.effectiveShowSidebar && statsOpen) statsOpen = false;
  });

  function toggleStats() {
    if (layout.showSidebar) statsOpen = !statsOpen;
  }

  /** A speed limit that a warning in Path Statistics offers, set on its path or chain. */
  function applySpeedFixFromStats(fix: SpeedFix) {
    if (!confirmFollowedJavaEdit()) return;
    linesStore.set(applySpeedFix(get(linesStore), fix));
    recordChange(
      fix.field === "chainMaxSpeed" ? "Set Chain Max Speed" : "Set Max Speed",
    );
  }

  function handleSplitPath() {
    if (!confirmFollowedJavaEdit()) return;
    const prediction = playback.timePrediction;
    if (!prediction?.totalTime) return;
    const res = splitPathAtPercent(
      get(percentStore),
      prediction,
      get(linesStore),
      get(sequenceStore),
    );
    if (!res) return;

    linesStore.set(res.lines);
    sequenceStore.set(res.sequence);
    recordChange("Split Path");

    // Select the split point
    const splitLine = res.lines[res.splitIndex];
    if (splitLine?.id) {
      selectedLineId.set(splitLine.id);
      selectedPointId.set(`point-${res.splitIndex + 1}-0`);
    }
  }

  // Clicking anywhere outside a selected wait deselects it.
  function clearWaitSelectionOnOutsideClick(e: MouseEvent) {
    const sel = get(selectedPointId);
    if (!sel || !sel.startsWith("wait-")) return;
    let el = e.target as Element | null;
    while (el) {
      if (el.classList?.contains("wait-row")) return;
      if (el.id?.startsWith("wait-") || el.id?.startsWith("wait-event-"))
        return;
      el = el.parentElement;
    }
    selectedPointId.set(null);
  }

  function handleWindowClick(e: MouseEvent) {
    if (settings?.robotImage === "/JefferyThePotato.png") {
      firePotatoConfetti(e.clientX, e.clientY);
    }
  }

  // Opens the export dialog when something sets `exportDialogState`.
  $effect(() => {
    if ($exportDialogState.isOpen && exportDialog) {
      exportDialog.openWithFormat($exportDialogState.format);
      // Reset the trigger so Svelte reactivity doesn't re-open it unintentionally
      exportDialogState.update((s) => ({ ...s, isOpen: false }));
    }
  });
</script>

<svelte:window
  bind:innerWidth={layout.innerWidth}
  onclick={handleWindowClick}
  onfocus={fetchGitStatus}
  onbeforeunload={handleBeforeUnload}
  onmouseup={layout.stopResize}
  onmousemove={layout.handleMouseMove}
  ontouchend={layout.stopResize}
  ontouchmove={layout.handleTouchMove}
/>
<svelte:document onclick={clearWaitSelectionOnOutsideClick} />

<KeyboardShortcuts
  saveProject={handleSaveProject}
  resetProject={handleResetProject}
  {saveFileAs}
  exportGif={() => showExportGif.set(true)}
  exportImage={() => showExportImage.set(true)}
  {undoAction}
  {redoAction}
  play={playback.play}
  pause={playback.pause}
  resetAnimation={playback.reset}
  stepForward={playback.stepForward}
  stepBackward={playback.stepBackward}
  {recordChange}
  splitPath={handleSplitPath}
  bind:controlTabRef
  bind:activeControlTab
  {toggleStats}
  toggleControlTab={() => (layout.showSidebar = !layout.showSidebar)}
  openWhatsNew={() => showWhatsNew.set(true)}
  toggleSidebar={() => {
    settingsStore.update((s) => ({
      ...s,
      sidebarExpanded: !s.sidebarExpanded,
    }));
  }}
  {fieldRenderer}
/>

{#if fieldRenderer && ($showExportGif || $showExportImage)}
  {@const two = fieldRenderer.getTwoInstance()}
  {@const scales = fieldRenderer.getScales()}
  {#if two && $showExportGif && playback.controller}
    <ExportGifDialog
      bind:show={$showExportGif}
      twoInstance={two}
      animationController={playback.controller}
      {settings}
      robotLengthPx={scales.x(robotLength) - scales.x(0)}
      robotWidthPx={scales.x(robotWidth) - scales.x(0)}
      robotStateFunction={(p) => playback.poseAtPercent(p, scales.x, scales.y)}
      onclose={() => showExportGif.set(false)}
    />
  {/if}
  {#if two && $showExportImage}
    <ExportImageDialog
      bind:show={$showExportImage}
      twoInstance={two}
      {settings}
      robotLengthPx={scales.x(robotLength) - scales.x(0)}
      robotWidthPx={scales.x(robotWidth) - scales.x(0)}
      xScale={scales.x}
      yScale={scales.y}
      robotState={{
        x: $startPointStore.x,
        y: $startPointStore.y,
        heading: playback.poseAtPercent(0).heading,
      }}
      onclose={() => showExportImage.set(false)}
    />
  {/if}
{/if}

{#if $showStrategySheet && fieldRenderer}
  <StrategySheetPreview
    bind:isOpen={$showStrategySheet}
    twoInstance={fieldRenderer.getTwoInstance()}
    startPoint={$startPointStore}
    lines={$linesStore}
    sequence={$sequenceStore}
    bind:settings={$settingsStore}
    timePrediction={playback.timePrediction}
  />
{/if}

{#if statsOpen}
  <PathStatisticsDialog
    bind:isOpen={statsOpen}
    lines={$linesStore}
    sequence={$sequenceStore}
    settings={$settingsStore}
    startPoint={$startPointStore}
    controlRect={layout.controlTabRect}
    percent={$percentStore}
    totalSeconds={playback.effectiveDuration}
    onSeek={playback.seek}
    onApplyFix={applySpeedFixFromStats}
    onClose={() => (statsOpen = false)}
  />
{/if}

<WhatsNewDialog bind:show={$showWhatsNew} onclose={closeWhatsNew} />
<ProjectFolderDialog />
<NotificationToast />
<!-- Release notes mean nothing to someone who only just started. -->
<OnboardingTutorial
  whatsNewOpen={$showWhatsNew}
  {isLoaded}
  ontutorialComplete={() =>
    settingsStore.update((s) => ({ ...s, lastSeenVersion: pkg.version }))}
/>

<UnsavedChangesGuard bind:this={unsavedGuard} onReset={performReset} />

<StoreDialogs {recordChange} />

<ExportCodeDialog
  bind:this={exportDialog}
  bind:isOpen={exportCodeOpen}
  bind:startPoint={$startPointStore}
  bind:lines={$linesStore}
  bind:sequence={$sequenceStore}
  bind:shapes={$shapesStore}
  onOpenFieldTab={() => {
    layout.showSidebar = true;
    activeControlTab = "field";
  }}
/>

<BatchProgressDialog />
<FeedbackDialog />
<RatingDialog />

<FileDropZone />
<ConfirmDialog />

<div
  class="h-screen w-full flex flex-col overflow-hidden bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 font-sans"
>
  {#if !$isPresentationMode}
    <div class="flex-none z-50" role="banner">
      <h1 class="sr-only">Turtle Tracer</h1>
      <Navbar
        bind:settings={$settingsStore}
        {robotLength}
        {robotWidth}
        bind:showSidebar={layout.showSidebar}
        isLargeScreen={layout.isLargeScreen}
        saveProject={handleSaveProject}
        {saveFileAs}
        exportGif={() => showExportGif.set(true)}
      />
    </div>
  {/if}

  <div
    role="main"
    class="flex-1 min-h-0 flex flex-row items-stretch overflow-hidden relative gap-0 w-full"
  >
    {#if !$isPresentationMode}
      <LeftSidebar
        {undoAction}
        {redoAction}
        {restoreAction}
        {canUndo}
        {canRedo}
        {history}
        resetProject={handleResetProject}
        settings={$settingsStore}
      />
    {/if}

    <div
      class="flex-1 min-h-0 flex flex-col lg:flex-row items-stretch lg:overflow-hidden relative gap-0"
      bind:clientHeight={layout.mainContentHeight}
      bind:clientWidth={layout.mainContentWidth}
      bind:this={layout.mainContentDiv}
    >
      <div
        id="field-container"
        class="flex-none flex justify-center items-center relative transition-all ease-in-out bg-white dark:bg-black lg:dark:bg-black/40 overflow-hidden"
        class:duration-300={!layout.resizeMode}
        class:duration-0={layout.resizeMode}
        style:width={layout.fieldContainerWidth}
        style:height={layout.fieldContainerHeight}
        style:min-height={layout.fieldContainerMinHeight}
      >
        <div
          class="relative shadow-inner w-full h-full flex justify-center items-center"
        >
          <button
            id="field-container-anchor"
            type="button"
            class="absolute inset-0 opacity-0 pointer-events-none"
            aria-label="Field workspace tutorial target"
            title="Field workspace tutorial target"
            tabindex={$startTutorial ? 0 : -1}
          ></button>
          <FieldRenderer
            bind:this={fieldRenderer}
            width={layout.fieldRenderWidth}
            height={layout.fieldRenderHeight}
            timePrediction={playback.timePrediction}
            committedRobotState={playback.committedRobotState}
            {previewOptimizedLines}
            onRecordChange={recordChange}
          />
        </div>
      </div>

      {#if layout.isLargeScreen && layout.effectiveShowSidebar && !$isPresentationMode}
        <ResizeHandle
          direction="horizontal"
          onstart={(pointer) => layout.startResize("horizontal", pointer)}
          onkeydown={(e) => layout.resizeWithKeyboard(e, "horizontal")}
          onreset={() => layout.resetFieldWidth()}
        />
      {:else if !layout.isLargeScreen && layout.effectiveShowSidebar && !$isPresentationMode}
        <ResizeHandle
          direction="vertical"
          onstart={() => layout.startResize("vertical")}
          onkeydown={(e) => layout.resizeWithKeyboard(e, "vertical")}
          onreset={() => layout.resetFieldHeight()}
        />
      {/if}

      <div
        bind:this={layout.controlTabContainer}
        class="relative flex-1 h-auto lg:h-full min-h-0 min-w-0 transition-transform duration-300 ease-in-out transform bg-neutral-50 dark:bg-neutral-900"
        class:translate-x-full={!layout.effectiveShowSidebar &&
          layout.isLargeScreen}
        class:translate-y-full={!layout.effectiveShowSidebar &&
          !layout.isLargeScreen}
        class:overflow-hidden={!layout.effectiveShowSidebar}
        class:hidden={layout.controlTabHidden}
        class:controlTabBlurred={statsOpen}
      >
        {#if statsOpen}
          <div
            class="control-tab-overlay absolute inset-0 z-40"
            role="button"
            aria-label="Dismiss statistics"
            tabindex="0"
            onclick={() => (statsOpen = false)}
            onkeydown={(e) => {
              if (e.key === "Enter" || e.key === " " || e.key === "Spacebar")
                statsOpen = false;
            }}
          ></div>
        {/if}

        <ControlTab
          bind:this={controlTabRef}
          bind:playing={$playingStore}
          play={playback.play}
          pause={playback.pause}
          bind:startPoint={$startPointStore}
          bind:lines={$linesStore}
          bind:sequence={$sequenceStore}
          bind:settings={$settingsStore}
          bind:percent={$percentStore}
          bind:robotXY={$robotXYStore}
          bind:robotHeading={$robotHeadingStore}
          bind:shapes={$shapesStore}
          handleSeek={playback.seek}
          bind:loopAnimation={$loopAnimationStore}
          {recordChange}
          playbackSpeed={$playbackSpeedStore}
          setPlaybackSpeed={(speed: number) => playbackSpeedStore.set(speed)}
          bind:statsOpen
          bind:activeTab={activeControlTab}
          onPreviewChange={(lines: Line[] | null) =>
            (previewOptimizedLines = lines)}
          totalSeconds={playback.effectiveDuration}
          splitPath={handleSplitPath}
        />
      </div>
    </div>
  </div>
</div>

<style>
  /* Dim the control tab when the stats panel is open; clicking the background closes the panel */
  .controlTabBlurred {
    opacity: 0.88;
    transition: opacity 0.15s ease;
    position: relative;
  }

  /* Overlay that sits above the control tab contents while stats are open */
  .control-tab-overlay {
    cursor: pointer;
    background: transparent; /* keep the dimmed control tab visible */
    outline: none;
  }

  .control-tab-overlay:focus {
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
    border-radius: 8px;
  }
</style>
