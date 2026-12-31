<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<!-- Says what the path checks would, before the path leaves the app. -->
<script lang="ts">
  import { findIssues, listIssues } from "../../../utils/validation";
  import type {
    Line,
    Point,
    SequenceItem,
    Settings,
    Shape,
  } from "../../../types";
  import { selectedLineId, selectedPointId } from "../../../stores";
  import { ChevronRightIcon, TriangleWarningIcon } from "../icons";
  import { ui } from "../../ui";

  interface Props {
    startPoint: Point;
    lines: Line[];
    sequence: SequenceItem[];
    shapes: Shape[];
    settings: Settings;
    /** Closes the window so the field can be seen. Without it there's no button. */
    onShow?: () => void;
  }

  let { startPoint, lines, sequence, shapes, settings, onShow }: Props =
    $props();

  let issues = $derived(
    settings.validationDisabled
      ? []
      : listIssues(
          findIssues(startPoint, lines, settings, sequence, shapes),
          lines,
          shapes,
          sequence,
        ),
  );

  let first = $derived(issues.find((i) => i.index !== undefined)?.index);

  function show() {
    if (first === undefined) return;
    selectedLineId.set(lines[first]?.id ?? null);
    selectedPointId.set(`point-${first + 1}-0`);
    onShow?.();
  }
</script>

{#if issues.length}
  <div
    role="alert"
    class="{ui.alert.warning} flex items-start gap-2 text-sm print:hidden"
  >
    <TriangleWarningIcon className="size-5 shrink-0 mt-1" />
    <details class="group flex-1 min-w-0">
      <summary
        class="flex items-center gap-1 py-1 cursor-pointer select-none font-semibold list-none [&::-webkit-details-marker]:hidden"
      >
        {issues.length} path {issues.length === 1 ? "problem" : "problems"}
        <ChevronRightIcon
          className="size-4 transition-transform group-open:rotate-90"
        />
      </summary>
      <ul class="max-h-[9.5rem] overflow-y-auto">
        {#each issues as issue (issue.text)}
          <li>{issue.text}</li>
        {/each}
      </ul>
    </details>
    {#if onShow && first !== undefined}
      <button class={ui.btnSm.secondary} onclick={show}>Show on field</button>
    {/if}
  </div>
{/if}
