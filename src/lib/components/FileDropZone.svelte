<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { handleExternalFileOpen } from "../../utils/fileHandlers";
  import { isSupportedProjectFileName } from "../../utils/fileExtensions";
  import { diskPathOf, getElectronAPI } from "../../utils/platform";
  import { CloudArrowUpIcon } from "./icons";
  import { ui } from "../ui";

  let isDraggingFile = $state(false);
  // dragenter/dragleave fire for every child element, so count them.
  let dragDepth = 0;

  const carriesFiles = (e: DragEvent) =>
    e.dataTransfer?.types?.includes("Files");

  function handleDragEnter(e: DragEvent) {
    e.preventDefault();
    if (carriesFiles(e)) {
      dragDepth++;
      isDraggingFile = true;
    }
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) isDraggingFile = false;
  }

  async function handleDrop(e: DragEvent) {
    dragDepth = 0;
    isDraggingFile = false;

    // Leave internal drags (e.g. reordering) alone.
    if (!carriesFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();

    const file = e.dataTransfer?.files[0];
    if (!file || !getElectronAPI()) return;

    if (!isSupportedProjectFileName(file.name)) {
      alert("Please drop a .turt or .pp file.");
      return;
    }

    const path = diskPathOf(file);
    if (!path) {
      alert(
        "Cannot determine file path. If you are running in a browser, this feature is not supported.",
      );
      return;
    }

    try {
      await handleExternalFileOpen(path);
    } catch (err) {
      console.error("Error opening dropped file:", err);
      alert("Failed to open file: " + err);
    }
  }
</script>

<svelte:window
  ondragenter={handleDragEnter}
  ondragleave={handleDragLeave}
  ondragover={(e) => e.preventDefault()}
  ondrop={handleDrop}
/>

{#if isDraggingFile}
  <div
    class="fixed inset-0 z-[100] bg-emerald-500/20 border-4 border-emerald-500 flex items-center justify-center pointer-events-none"
  >
    <div class="{ui.popover} p-8 flex flex-col items-center">
      <CloudArrowUpIcon
        className="size-12 text-emerald-600 dark:text-emerald-400 mb-4"
      />
      <h2 class="text-2xl font-bold mb-2 dark:text-white">Drop to Open</h2>
      <p class="text-neutral-500 dark:text-neutral-400">
        Release the file to open project
      </p>
    </div>
  </div>
{/if}
