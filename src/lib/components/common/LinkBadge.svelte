<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<!-- The purple link icon on a name field (path, wait or turn), with a tooltip saying what it shares. Shows nothing without a note. -->
<script lang="ts">
  import { tooltipPortal } from "../../actions/portal";
  import { LinkIcon } from "../icons";

  let {
    title,
    note,
    onhover,
    class: className = "",
  }: {
    /** Bold first line of the tooltip, e.g. "Linked Path". */
    title: string;
    /** The tooltip text; empty when the item is not linked. */
    note: string;
    /** Told when the pointer enters or leaves the icon, so the name field can react. */
    onhover?: (hovered: boolean) => void;
    /** Where to put it inside the field's `relative` box, e.g. "right-2". */
    class?: string;
  } = $props();

  let hovered = $state(false);
  const hover = (on: boolean) => {
    hovered = on;
    onhover?.(on);
  };
  let anchor: HTMLElement | undefined = $state();
</script>

{#if note}
  <div
    bind:this={anchor}
    role="presentation"
    class="absolute top-1/2 -translate-y-1/2 text-purple-500 cursor-help flex items-center justify-center {className}"
    onmouseenter={() => hover(true)}
    onmouseleave={() => hover(false)}
  >
    <LinkIcon className="w-3.5 h-3.5" />
    {#if hovered}
      <div
        use:tooltipPortal={anchor ?? null}
        class="w-64 p-2 bg-purple-100 dark:bg-purple-900 border border-purple-300 dark:border-purple-700 rounded shadow-lg text-xs text-purple-900 dark:text-purple-100 z-50 pointer-events-none"
      >
        <strong>{title}</strong><br />
        {note}
      </div>
    {/if}
  </div>
{/if}
