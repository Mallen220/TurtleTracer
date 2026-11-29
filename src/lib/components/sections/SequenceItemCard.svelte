<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<!--
  The card shared by waits, turns and macros in the path list: a header with
  the item's name and its show/lock/move/delete buttons, the item's own
  settings, and buttons to insert another step after it.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { selectedPointId, selectedLineId } from "../../../stores";
  import CardControls from "./CardControls.svelte";
  import type { ActionDefinition, SequenceItem } from "../../../types/index";
  import InsertAfterBar from "./InsertAfterBar.svelte";
  import { ChevronRightIcon } from "../icons";
  import SearchableDropdown from "../common/SearchableDropdown.svelte";
  import LinkBadge from "../common/LinkBadge.svelte";

  type Step = Extract<SequenceItem, { kind: "wait" | "rotate" | "macro" }>;

  // Full class names, so Tailwind can find them.
  const ACCENTS = {
    amber: {
      selected: "border-amber-400 ring-1 ring-amber-400/20",
      text: "text-amber-700 dark:text-amber-400",
      focus: "focus-visible:ring-amber-500",
      input: "focus:ring-amber-500/20 focus:border-amber-500",
    },
    pink: {
      selected: "border-pink-500 ring-1 ring-pink-500/20",
      text: "text-pink-600 dark:text-pink-400",
      focus: "focus-visible:ring-pink-500",
      input: "focus:ring-pink-500/20 focus:border-pink-500",
    },
    teal: {
      selected: "border-teal-400 ring-1 ring-teal-400/20",
      text: "text-teal-700 dark:text-teal-400",
      focus: "focus-visible:ring-teal-500",
      input: "focus:ring-teal-500/20 focus:border-teal-500",
    },
  };

  interface Props {
    item: Step;
    sequence: SequenceItem[];
    collapsed?: boolean;
    /** "Wait", "Rotate", "Macro": shown on the card and in button labels. */
    label: string;
    accent: keyof typeof ACCENTS;
    namePlaceholder?: string;
    onRename: (name: string) => void;
    /** Names the name field suggests: those of other items of the same kind. */
    nameOptions?: string[];
    /** Shown in a tooltip when other items share this one's settings. */
    linkedNote?: string | null;
    onRemove: () => void;
    onAddAction?: (def: ActionDefinition) => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    canMoveUp?: boolean;
    canMoveDown?: boolean;
    recordChange?: () => void;
    /** Extra header buttons, before Delete. */
    headerButtons?: Snippet;
    children: Snippet;
  }

  let {
    item,
    sequence = $bindable(),
    collapsed = $bindable(false),
    label,
    accent,
    namePlaceholder = label,
    onRename,
    nameOptions = [],
    linkedNote = null,
    onRemove,
    onAddAction,
    onMoveUp,
    onMoveDown,
    canMoveUp = true,
    canMoveDown = true,
    recordChange,
    headerButtons,
    children,
  }: Props = $props();

  let colors = $derived(ACCENTS[accent]);
  let selectionId = $derived(`${item.kind}-${item.id}`);
  let isSelected = $derived($selectedPointId === selectionId);
  let isHidden = $derived(item.hidden ?? false);
  let linkHovered = $state(false);

  function select() {
    if (item.locked) return;
    selectedPointId.set(selectionId);
    selectedLineId.set(null);
  }

  function toggle(flag: "hidden" | "locked") {
    sequence = sequence.map((s) =>
      s.kind === item.kind && s.id === item.id ? { ...s, [flag]: !s[flag] } : s,
    );
    recordChange?.();
  }

  const stop = (e: Event) => e.stopPropagation();
  const iconButton = `p-1.5 min-h-6 min-w-6 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-500 dark:text-neutral-400 transition-colors focus:outline-none focus-visible:ring-2`;
  const moveButton = `p-1 min-h-6 min-w-6 rounded-md hover:bg-white dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400 disabled:opacity-30 disabled:hover:bg-transparent transition-all shadow-sm hover:shadow focus:outline-none focus-visible:ring-2`;
</script>

<!-- A group, not a button: it holds buttons and fields of its own. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  role="group"
  tabindex="0"
  aria-label={label}
  aria-current={isSelected ? "true" : undefined}
  class="bg-white dark:bg-neutral-800 rounded-md shadow-sm border transition-all duration-200 {isSelected
    ? colors.selected
    : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600'} {isHidden
    ? 'opacity-50 grayscale-[50%]'
    : ''}"
  onclick={(e) => {
    e.stopPropagation();
    select();
  }}
  onkeydown={(e) => {
    // Keys typed into the fields inside belong to them.
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      select();
    }
  }}
>
  <div class="flex items-center justify-between p-3 gap-3">
    <div class="flex items-center gap-3 flex-1 min-w-0">
      <button
        onclick={(e) => {
          e.stopPropagation();
          collapsed = !collapsed;
        }}
        class="flex items-center gap-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-500 dark:text-neutral-400 transition-colors px-1 py-1 focus:outline-none focus-visible:ring-2 {colors.focus}"
        title="{collapsed ? 'Expand' : 'Collapse'} {label.toLowerCase()}"
        aria-label="{collapsed ? 'Expand' : 'Collapse'} {label.toLowerCase()}"
        aria-expanded={!collapsed}
      >
        <ChevronRightIcon
          className="size-3.5 transition-transform duration-200 {collapsed
            ? 'rotate-0'
            : 'rotate-90'}"
        />
        <span
          class="text-xs font-bold uppercase tracking-wider whitespace-nowrap {colors.text}"
          >{label}</span
        >
      </button>

      <div class="relative flex-1 min-w-0">
        <SearchableDropdown
          value={item.name}
          options={nameOptions}
          placeholder={namePlaceholder}
          label="{label} name"
          title="Edit {label.toLowerCase()} name"
          inputClass="w-full pl-2 pr-2 py-1.5 text-sm bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md focus:ring-2 outline-none transition-all placeholder-neutral-400 truncate {colors.input} {linkHovered
            ? 'text-purple-500'
            : ''}"
          disabled={item.locked}
          onchange={onRename}
          onblur={() => recordChange?.()}
          onclick={stop}
        />
        <LinkBadge
          title="Linked {label}"
          note={linkedNote ?? ""}
          onhover={(on) => (linkHovered = on)}
          class="right-2"
        />
      </div>
    </div>

    <CardControls
      {label}
      hidden={isHidden}
      locked={!!item.locked}
      {canMoveUp}
      {canMoveDown}
      ontoggleHidden={() => toggle("hidden")}
      ontoggleLocked={() => toggle("locked")}
      {onMoveUp}
      {onMoveDown}
      {onRemove}
      buttonClass="{iconButton} {colors.focus}"
      moveClass="{moveButton} {colors.focus}"
      lockedIconClass={colors.text}
      deleteTitle="Remove {label}"
      extra={headerButtons}
    />
  </div>

  {#if !collapsed}
    <div class="px-3 pb-3 space-y-4">
      {@render children()}

      <InsertAfterBar {onAddAction} />
    </div>
  {/if}
</div>
