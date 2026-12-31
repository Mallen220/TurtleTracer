<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { tick } from "svelte";
  import { classLine } from "../../../utils/classLine";
  import { getElectronAPI } from "../../../utils/platform";
  import { triggerDownload } from "../../../utils/file";
  import { projectFileJson } from "../../../utils/fileHandlers";
  import type {
    Point,
    Line,
    SequenceItem,
    Settings,
    Shape,
    CommandLibraryId,
  } from "../../../types/index";
  import { exporterRegistry } from "../../exporters";
  import {
    currentFilePath,
    notification,
    showSettings,
    settingsActiveTab,
  } from "../../../stores";
  import debounce from "lodash/debounce";
  import { onMount } from "svelte";
  import codeStyle from "svelte-highlight/styles/androidstudio";
  import { get } from "svelte/store";
  import { extraDataStore } from "../../projectStore";
  import { getShortcutFromSettings } from "../../../utils";
  import { diffLines } from "diff";
  import hljs from "highlight.js/lib/core";
  import java from "highlight.js/lib/languages/java";
  import kotlin from "highlight.js/lib/languages/kotlin";
  import json from "highlight.js/lib/languages/json";
  import plaintext from "highlight.js/lib/languages/plaintext";
  import { slide } from "svelte/transition";
  import {
    highlightAndSplit,
    highlightPoints,
  } from "../../../utils/htmlHighlighter";
  import LoadingSpinner from "../common/LoadingSpinner.svelte";
  import { CogIcon, DownloadIcon, CheckIcon, ClipboardIcon } from "../icons";
  import { ui } from "../../ui";

  hljs.registerLanguage("java", java);
  hljs.registerLanguage("kotlin", kotlin);
  hljs.registerLanguage("json", json);
  hljs.registerLanguage("plaintext", plaintext);

  interface Props {
    startPoint: Point;
    lines: Line[];
    sequence: SequenceItem[];
    shapes?: Shape[];
    settings: Settings;
    isActive?: boolean;
  }

  let {
    startPoint,
    lines,
    sequence,
    shapes = [],
    settings,
    isActive = false,
  }: Props = $props();

  const electronAPI = getElectronAPI();

  // Points exports cycle colors per pose; everything else is syntax-highlighted.
  const highlight = (src: string, lang: string) =>
    format === "points" ? highlightPoints(src) : highlightAndSplit(src, lang);

  let code = $state("");
  let previousCode = "";
  let isGenerating = $state(false);
  let format = $state<"java" | "sequential" | "points" | "json">("java");
  let targetLibrary: CommandLibraryId = $state("SolversLib");
  // The OpMode and sequential exports can be written in either language.
  let kotlinCode = $derived(
    (format === "java" || format === "sequential") &&
      settings?.codeLanguage === "kotlin",
  );
  let downloadExt = $derived(
    format === "points"
      ? "txt"
      : format === "json"
        ? "turt"
        : kotlinCode
          ? "kt"
          : "java",
  );

  $effect(() => {
    if (settings) {
      if (settings.autoExportFormat) {
        format = settings.autoExportFormat;
      } else {
        format = "java";
      }

      if (settings.autoExportTargetLibrary) {
        targetLibrary = settings.autoExportTargetLibrary;
      }
    }
  });

  interface DiffLine {
    content: string; // HTML content
    type: "added" | "removed" | "unchanged" | "modified";
    id: string; // Unique ID for keying
  }

  let displayLines: DiffLine[] = $state([]);

  // Open on the class, not the banner comment above it. Only when the code
  // first appears, so a live update doesn't move the reader.
  function scrollToClass(node: HTMLElement) {
    const index = classLine(
      displayLines.map((line) => line.content.replace(/<[^>]*>/g, "")),
    );
    tick().then(() => {
      const rows = node.children as HTMLCollectionOf<HTMLElement>;
      if (index > 0 && rows[index]) {
        node.scrollTop = rows[index - 1].offsetTop - rows[0].offsetTop;
      }
    });
  }

  // Debounced generator to avoid UI freezing
  const updateCode = debounce(async () => {
    isGenerating = true;
    try {
      let newCode = "";
      if (format === "json") {
        newCode = await projectFileJson(get(currentFilePath) || undefined);
      } else {
        const registry = get(exporterRegistry);
        const exporter = registry[format];
        if (exporter) {
          const settingsObj = {
            ...settings,
            fileName: get(currentFilePath),
            exportFullCode: settings.autoExportFullClass ?? true,
            packageName: settings.javaPackageName,
            telemetryImpl: settings.telemetryImplementation,
            hardcodeValues: settings.autoExportEmbedPoseData,
            targetLibrary: targetLibrary,
          };
          newCode = await exporter.exportCode(
            { startPoint, lines, shapes, sequence, extraData: $extraDataStore },
            settingsObj,
          );
        }
      }

      let codeLanguage = kotlinCode ? "kotlin" : "java";
      if (format === "points") codeLanguage = "plaintext";
      if (format === "json") codeLanguage = "json";

      if (code) {
        const oldLinesHL = highlight(previousCode, codeLanguage);
        const newLinesHL = highlight(newCode, codeLanguage);

        const diffs = diffLines(previousCode, newCode);
        let newDisplayLines: DiffLine[] = [];
        let lineCounter = 0;
        let oldLineIndex = 0;
        let newLineIndex = 0;

        diffs.forEach((part, partIdx) => {
          // Get line count for this part (matching old behavior of ignoring trailing newline)
          const partLinesRaw = part.value.replaceAll(/\n$/g, "").split("\n");
          const count = partLinesRaw.length;

          if (part.added) {
            for (let i = 0; i < count; i++) {
              newDisplayLines.push({
                content: newLinesHL[newLineIndex + i] || partLinesRaw[i],
                type: "added",
                id: `add-${partIdx}-${i}-${Date.now()}`,
              });
            }
            newLineIndex += count;
          } else if (part.removed) {
            for (let i = 0; i < count; i++) {
              newDisplayLines.push({
                content: oldLinesHL[oldLineIndex + i] || partLinesRaw[i],
                type: "removed",
                id: `rem-${partIdx}-${i}-${Date.now()}`,
              });
            }
            oldLineIndex += count;
          } else {
            for (let i = 0; i < count; i++) {
              newDisplayLines.push({
                content: newLinesHL[newLineIndex + i] || partLinesRaw[i],
                type: "unchanged",
                id: `uc-${lineCounter++}`,
              });
            }
            oldLineIndex += count;
            newLineIndex += count;
          }
        });

        for (let i = 0; i < newDisplayLines.length - 1; i++) {
          if (
            newDisplayLines[i].type === "removed" &&
            newDisplayLines[i + 1].type === "added"
          ) {
            newDisplayLines[i + 1].type = "modified";
          }
        }

        displayLines = newDisplayLines;
        previousCode = newCode;
        code = newCode;
      } else {
        code = newCode;
        previousCode = newCode;
        const hlLines = highlight(newCode, codeLanguage);
        displayLines = hlLines.map((content, i) => ({
          content,
          type: "unchanged",
          id: `initial-${i}`,
        }));
      }
    } catch (err) {
      console.error("Error generating code:", err);
      code = "// Error generating code. See console for details.";
    } finally {
      isGenerating = false;
    }
  }, 1000);

  $effect(() => {
    // Snapshots read every nested field, so any edit re-runs the export.
    $state.snapshot(startPoint);
    $state.snapshot(lines);
    $state.snapshot(sequence);
    $state.snapshot(settings);
    // The project's alliance mirroring is kept in its extraData.
    $extraDataStore;
    $currentFilePath;
    format;
    targetLibrary;

    if (isActive) {
      updateCode();
    }
  });

  onMount(() => {
    if (isActive) {
      updateCode();
      updateCode.flush();
    }
  });

  export function copyCode() {
    handleCopy();
  }

  export function downloadJava() {
    handleDownloadJava();
  }

  let copyButtonText = $state("Copy Code");

  function handleCopy() {
    navigator.clipboard.writeText(code).then(
      () => {
        copyButtonText = "Copied!";
        notification.set({
          message: "Code copied to clipboard!",
          type: "success",
        });
        setTimeout(() => {
          copyButtonText = "Copy Code";
        }, 2000);
      },
      () =>
        notification.set({
          message: "Couldn't copy to the clipboard.",
          type: "error",
        }),
    );
  }

  async function handleDownloadJava() {
    if (!code) return;

    // Prefer the project's file name if available, else try class name, else fallback
    const currentPath = get(currentFilePath);

    const ext = downloadExt;

    let defaultName = `AutoPath.${ext}`;
    if (currentPath) {
      const baseName = currentPath.split(/[\\\/]/).pop() || "";
      const short = baseName.replaceAll(/\.(pp|turt)$/gi, "") || "trajectory";
      defaultName = `${short}.${ext}`;
    } else if (format === "java" || format === "sequential") {
      const match = code.match(/class\s+(\w+)/);
      if (match) defaultName = `${match[1]}.${ext}`;
    }

    let dialogTitle = "Save File";
    let filterName = "Text File";
    if (ext === "java") {
      dialogTitle = "Save Generated Java";
      filterName = "Java File";
    } else if (ext === "kt") {
      dialogTitle = "Save Generated Kotlin";
      filterName = "Kotlin File";
    } else if (ext === "txt") {
      dialogTitle = "Save Points Array";
      filterName = "Text File";
    } else if (ext === "turt") {
      dialogTitle = "Save Project Data";
      filterName = "Turtle Tracer File";
    }

    try {
      const isVirtual = electronAPI ? electronAPI.isVirtual : true;
      if (
        !isVirtual &&
        electronAPI &&
        electronAPI.showSaveDialog &&
        electronAPI.writeFile
      ) {
        const filePath = await electronAPI.showSaveDialog({
          title: dialogTitle,
          defaultPath: defaultName,
          filters: [{ name: filterName, extensions: [ext] }],
        });

        if (filePath) {
          await electronAPI.writeFile(filePath, code);
          notification.set({ message: "Saved file.", type: "success" });
        }
      } else {
        triggerDownload(code, "text/plain", defaultName);
        notification.set({ message: "Downloaded file.", type: "success" });
      }
    } catch (err) {
      console.error("Error saving file:", err);
      notification.set({ message: "Failed to save file.", type: "error" });
    }
  }
</script>

<div
  class="w-full h-full flex flex-col overflow-hidden bg-neutral-50 dark:bg-neutral-900"
>
  <div class="{ui.bar} flex-none p-4 flex flex-wrap gap-4 items-center">
    <div class="flex flex-col gap-0.5">
      <div class="text-sm font-medium text-neutral-900 dark:text-neutral-100">
        Previewing: {format === "java"
          ? `OpMode (${kotlinCode ? "Kotlin" : "Java"})`
          : format === "sequential"
            ? `Sequential (${targetLibrary}${kotlinCode ? ", Kotlin" : ""})`
            : format === "points"
              ? "Points Array"
              : format === "json"
                ? "Project Data (.turt)"
                : "Custom Exporter"}
      </div>
      <div class="text-xs text-neutral-500 dark:text-neutral-400">
        Output format is controlled by Auto Export settings.
      </div>
    </div>

    <div class="flex-1"></div>

    <button
      onclick={() => {
        settingsActiveTab.set("code-export");
        showSettings.set(true);
      }}
      aria-label="Open auto export settings"
      class={ui.btn.ghost}
      title="Open Settings"
    >
      <CogIcon />
      Auto Export Settings
    </button>

    <button
      onclick={handleDownloadJava}
      class={ui.btn.primary}
      title={`Download as .${downloadExt}${getShortcutFromSettings(settings, "download-java")}`}
      aria-label="Download generated file"
      disabled={!code}
      aria-disabled={!code}
    >
      <DownloadIcon />
      Download .{downloadExt}
    </button>

    <button
      onclick={handleCopy}
      class={ui.btn.secondary}
      title={copyButtonText === "Copied!"
        ? "Copied!"
        : `Copy Code${getShortcutFromSettings(settings, "copy-code")}`}
      disabled={isGenerating || !code}
      aria-disabled={isGenerating || !code}
      aria-label="Copy generated code"
    >
      {#if isGenerating}
        <LoadingSpinner color="text-white" showText={false} />
        Generating...
      {:else if copyButtonText === "Copied!"}
        <CheckIcon />
        Copied!
      {:else}
        <ClipboardIcon />
        Copy Code
      {/if}
    </button>
  </div>

  <div
    class="flex-1 min-h-0 overflow-hidden relative group bg-[#282b2e] outline-none"
    id="code-preview-container"
    tabindex="-1"
  >
    <div class="inset-0 custom-scrollbar p-4 pt-4 pb-0 flex flex-col h-full">
      {#if displayLines.length > 0}
        <div
          use:scrollToClass
          class="font-mono text-sm leading-relaxed text-neutral-300 flex-1 overflow-auto"
        >
          {#each displayLines as line (line.id)}
            <div
              class="w-full whitespace-pre break-all flex"
              class:bg-green-900_30={line.type === "added"}
              class:bg-red-900_30={line.type === "removed"}
              class:bg-yellow-900_30={line.type === "modified"}
              class:text-green-200={line.type === "added"}
              class:text-red-200={line.type === "removed"}
              class:text-yellow-200={line.type === "modified"}
              class:opacity-50={line.type === "removed"}
              transition:slide|local={{ duration: 200 }}
            >
              <!-- Gutter marker -->
              <span class="w-6 shrink-0 text-center select-none opacity-50">
                {#if line.type === "added"}+
                {:else if line.type === "removed"}-
                {:else if line.type === "modified"}~
                {/if}
              </span>
              <!-- eslint-disable-next-line svelte/no-at-html-tags -->
              <span>{@html line.content || "<br class='select-none' />"}</span>
            </div>
          {/each}
        </div>
      {:else if isGenerating}
        <div
          class="flex-1 flex items-center justify-center text-neutral-500 dark:text-neutral-400"
        >
          Generating preview...
        </div>
      {:else}
        <div
          class="flex-1 flex items-center justify-center text-neutral-500 dark:text-neutral-400"
        >
          No code generated.
        </div>
      {/if}
    </div>
  </div>
</div>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html codeStyle}
</svelte:head>

<style>
  /* Custom highlighting classes */
  .bg-green-900_30 {
    background-color: rgba(20, 83, 45, 0.4);
  }
  .bg-red-900_30 {
    background-color: rgba(127, 29, 29, 0.4);
  }
  .bg-yellow-900_30 {
    background-color: rgba(113, 63, 18, 0.4);
  }
</style>
