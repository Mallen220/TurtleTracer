<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<!--
  Asks what to do with unsaved changes before the open project is replaced, or
  the app closes, and names a project that has never been saved.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import { get } from "svelte/store";
  import { currentFilePath, isUnsaved } from "../../stores";
  import {
    saveProject,
    joinPath,
    setUnsavedPrompt,
  } from "../../utils/fileHandlers";
  import { ensureDefaultProjectExtension } from "../../utils/fileExtensions";
  import { askConfirm } from "../../utils/confirm";
  import { getElectronAPI } from "../../utils/platform";
  import SaveNameDialog from "./dialogs/SaveNameDialog.svelte";
  import UnsavedChangesDialog from "./dialogs/UnsavedChangesDialog.svelte";

  interface Props {
    /** Starts a new project. Called once the user has dealt with unsaved changes. */
    onReset: () => void;
  }

  let { onReset }: Props = $props();

  let showSaveName = $state(false);
  let showUnsaved = $state(false);
  let answer: ((go: boolean) => void) | null = null;
  let resolveSaveName: ((name: string | null) => void) | null = null;

  function askForName(): Promise<string | null> {
    return new Promise((resolve) => {
      resolveSaveName = resolve;
      showSaveName = true;
    });
  }

  function answerSaveName(name: string | null) {
    resolveSaveName?.(name);
    resolveSaveName = null;
  }

  /**
   * Saves the project before the user moves on to something else. A project
   * that has never been saved is named and put in the project folder.
   * Returns false if the save failed or the user cancelled.
   */
  export async function saveBeforeContinuing(): Promise<boolean> {
    const electronAPI = getElectronAPI();
    const savedDir = get(currentFilePath)
      ? null
      : await electronAPI?.getSavedDirectory?.();
    if (!savedDir) return saveProject();

    const name = await askForName();
    if (!name) return false;
    const fileName = ensureDefaultProjectExtension(name);
    const path = joinPath(savedDir, fileName);
    if (
      (await electronAPI?.fileExists?.(path)) &&
      !(await askConfirm(`File "${fileName}" already exists. Overwrite it?`, {
        confirmLabel: "Overwrite",
        danger: true,
      }))
    ) {
      return false;
    }
    return saveProject({ path });
  }

  /** Resolves true once it's fine to leave the open project. */
  function ask(): Promise<boolean> {
    settle(false);
    showUnsaved = true;
    return new Promise((resolve) => (answer = resolve));
  }

  function settle(go: boolean) {
    answer?.(go);
    answer = null;
  }

  onMount(() => {
    setUnsavedPrompt(ask);
    return () => setUnsavedPrompt(async () => true);
  });

  /** Starts a new project, first asking about unsaved changes. */
  export function requestReset() {
    if (!get(isUnsaved)) return onReset();
    void ask().then((go) => {
      if (go) onReset();
    });
  }

  /** Asks about unsaved changes before the window closes. */
  export function requestClose() {
    void ask().then((go) => {
      if (go) getElectronAPI()?.sendCloseApproved?.();
    });
  }

  async function handleSave() {
    showUnsaved = false;
    settle(await saveBeforeContinuing());
  }

  function handleDiscard() {
    showUnsaved = false;
    settle(true);
  }

  function handleCancel() {
    showUnsaved = false;
    settle(false);
  }
</script>

<SaveNameDialog
  bind:show={showSaveName}
  onSave={answerSaveName}
  onCancel={() => answerSaveName(null)}
/>

<UnsavedChangesDialog
  bind:show={showUnsaved}
  onSave={handleSave}
  onDiscard={handleDiscard}
  onCancel={handleCancel}
/>
