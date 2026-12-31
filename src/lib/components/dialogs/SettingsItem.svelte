<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { InfoIcon, RotateCcwIcon } from "../icons/index";
  import { ui } from "../../ui";
  import { tooltipPortal } from "../../actions/portal";

  interface Props {
    label: string;
    description?: string;
    /** Longer explanation, shown in a hover note beside the label. */
    details?: string;
    searchQuery?: string;
    layout?: "col" | "row";
    section?: boolean;
    forId?: string;
    onReset?: (() => void) | undefined;
    isModified?: boolean;
    children?: import("svelte").Snippet;
  }

  let {
    label,
    description = "",
    details = "",
    searchQuery = "",
    layout = "col",
    section = false,
    forId = "",
    onReset = undefined,
    isModified = false,
    children,
  }: Props = $props();

  const uid = $props.id();
  const labelId = `${uid}-label`;
  const descriptionId = `${uid}-description`;
  // The checkbox the title should tick, when the caller didn't name a control.
  let boxId = $state("");

  /**
   * Names the form controls inside by this item's label, unless something else
   * already does, and points them at the description. Most settings put a bare checkbox or select in a SettingsItem
   * and would otherwise have no name for a screen reader.
   */
  function labelControls(node: HTMLElement) {
    const apply = () => {
      const box = node.querySelector<HTMLInputElement>("input[type=checkbox]");
      if (box && !forId) boxId = box.id ||= `${uid}-box`;
      for (const control of node.querySelectorAll<HTMLInputElement>(
        "input:not([type=hidden]), select, textarea",
      )) {
        if (description && !control.hasAttribute("aria-describedby")) {
          control.setAttribute("aria-describedby", descriptionId);
        }
        if (control.labels?.length) continue;
        if (control.hasAttribute("aria-label")) continue;
        if (control.hasAttribute("aria-labelledby")) continue;
        control.setAttribute("aria-labelledby", labelId);
      }
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(node, { childList: true, subtree: true });
    return { destroy: () => observer.disconnect() };
  }

  let info: HTMLElement | null = $state(null);
  let noteShown = $state(false);

  let isVisible = $derived(
    searchQuery === "" ||
      [label, description, details].some((text) =>
        text.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
  );
</script>

{#snippet moreInfo()}
  {#if details}
    <!-- A hover note like the TurtleTracerLib badge's. It is moved to the page body so the dialog's scrolling can't clip it, and starts at the icon. -->
    <button
      bind:this={info}
      type="button"
      class="inline-flex flex-shrink-0 items-center text-neutral-400 hover:text-emerald-600 focus-visible:text-emerald-600 dark:text-neutral-500 dark:hover:text-emerald-400 dark:focus-visible:text-emerald-400 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      aria-label="More about {label}"
      aria-describedby="{uid}-details"
      onmouseenter={() => (noteShown = true)}
      onmouseleave={() => (noteShown = false)}
      onfocus={() => (noteShown = true)}
      onblur={() => (noteShown = false)}
    >
      <InfoIcon />
    </button>
    <span id="{uid}-details" class="sr-only">{details}</span>
    {#if noteShown}
      <div
        use:tooltipPortal={info}
        data-align="left"
        aria-hidden="true"
        class="{ui.tooltip} !whitespace-normal w-64 text-left font-normal"
      >
        {details}
      </div>
    {/if}
  {/if}
{/snippet}

<div
  class="transition-all duration-200"
  class:hidden={!isVisible}
  class:visible-setting={isVisible}
  class:mb-4={!section && layout === "col"}
  class:mb-3={!section && layout === "row"}
>
  {#if section}
    {@render children?.()}
  {:else if layout === "col"}
    <div class="mb-1">
      <div class="flex items-center gap-1.5">
        <label
          for={forId || boxId || undefined}
          id={labelId}
          class="{ui.label} block"
        >
          {label}
        </label>
        {@render moreInfo()}
        {#if onReset && isModified}
          <button
            type="button"
            class="{ui.iconBtnSm.neutral} ml-auto"
            title="Reset to default"
            onclick={onReset}
            aria-label="Reset to default"
          >
            <RotateCcwIcon className="size-5" />
          </button>
        {/if}
      </div>
      {#if description}
        <div
          id={descriptionId}
          class="text-xs text-neutral-500 dark:text-neutral-400 font-normal mt-0.5"
        >
          {description}
        </div>
      {/if}
    </div>
    <div class="contents" use:labelControls>
      {@render children?.()}
    </div>
  {:else}
    <div class="{ui.card} flex items-center justify-between p-3">
      <div class="flex-1 mr-4">
        <div class="flex items-center gap-2 mb-1">
          <label
            for={forId || boxId || undefined}
            id={labelId}
            class="{ui.label} block"
          >
            {label}
          </label>
          {@render moreInfo()}
          {#if onReset && isModified}
            <button
              type="button"
              class="{ui.iconBtnSm.neutral} flex-shrink-0"
              title="Reset to default"
              onclick={onReset}
              aria-label="Reset to default"
            >
              <RotateCcwIcon className="size-5" />
            </button>
          {/if}
        </div>
        {#if description}
          <div
            id={descriptionId}
            class="text-xs text-neutral-500 dark:text-neutral-400"
          >
            {description}
          </div>
        {/if}
      </div>
      <div class="contents" use:labelControls>
        {@render children?.()}
      </div>
    </div>
  {/if}
</div>
