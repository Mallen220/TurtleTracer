<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { tick } from "svelte";
  import { slide } from "svelte/transition";
  import { ui } from "../../ui";

  interface Props {
    value?: string;
    options?: string[];
    placeholder?: string;
    disabled?: boolean;
    onchange?: (val: string) => void;
    onblur?: () => void;
    /** Classes for the text box; the default is the compact event-marker look. */
    inputClass?: string;
    /** Accessible name; defaults to the placeholder. */
    label?: string;
    /** Float the list over the page, for use inside a scrolling or clipping container. */
    fixed?: boolean;
    input?: HTMLInputElement;
    /** Anything else (title, onclick, {@attach}) goes onto the text box. */
    [key: string]: unknown;
  }

  let {
    value = $bindable(""),
    options = [],
    placeholder = "Search or add new...",
    disabled = false,
    onchange,
    onblur,
    inputClass = `${ui.inputXs} w-full`,
    label,
    fixed = false,
    input = $bindable(),
    ...rest
  }: Props = $props();

  // One id per instance: a page can hold many of these at once.
  const uid = $props.id();

  let isOpen = $state(false);
  let highlightedIndex = $state(-1);
  let box: DOMRect | undefined = $state();
  let listElement: HTMLDivElement | undefined = $state();

  // Fixed mode lifts the list to <body>: an ancestor with a transform would
  // otherwise make "fixed" relative to itself instead of the window.
  function toBody(node: HTMLElement, lift: boolean) {
    if (lift) document.body.appendChild(node);
  }

  // While open in fixed mode, follow the text box as the page scrolls or resizes.
  $effect(() => {
    if (!fixed || !isOpen) return;
    const place = () => (box = input?.getBoundingClientRect());
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  });
  // Opens upward when there is no room below (the list is at most 10rem tall).
  let fixedStyle = $derived(
    fixed && box
      ? `position:fixed;left:${box.left}px;width:${box.width}px;` +
          (box.bottom + 170 > window.innerHeight
            ? `bottom:${window.innerHeight - box.top + 4}px`
            : `top:${box.bottom + 4}px`)
      : undefined,
  );

  // Filter options based on current input
  let filteredOptions = $derived(
    options
      .filter((opt) => opt.toLowerCase().includes(value.toLowerCase()))
      .sort(),
  );

  // Reset highlight when options change
  $effect(() => {
    if (filteredOptions) {
      highlightedIndex = -1;
    }
  });

  function handleInput(e: Event) {
    value = (e.target as HTMLInputElement).value;
    isOpen = true;
    onchange?.(value);
  }

  function handleFocus() {
    isOpen = true;
  }

  function handleBlur() {
    onblur?.();
    setTimeout(() => {
      isOpen = false;
      highlightedIndex = -1;
    }, 150);
  }

  function selectOption(opt: string) {
    value = opt;
    isOpen = false;
    highlightedIndex = -1;
    onchange?.(value);
  }

  async function handleKeydown(e: KeyboardEvent) {
    if (disabled) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (isOpen) {
        highlightedIndex = (highlightedIndex + 1) % filteredOptions.length;
        scrollToHighlighted();
      } else {
        isOpen = true;
        highlightedIndex = 0;
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (isOpen) {
        highlightedIndex =
          (highlightedIndex - 1 + filteredOptions.length) %
          filteredOptions.length;
        scrollToHighlighted();
      } else {
        isOpen = true;
        highlightedIndex = filteredOptions.length - 1;
      }
    } else if (e.key === "Enter") {
      if (
        isOpen &&
        highlightedIndex >= 0 &&
        filteredOptions[highlightedIndex]
      ) {
        e.preventDefault();
        selectOption(filteredOptions[highlightedIndex]);
        input?.blur();
      } else {
        // Just standard enter behavior (submit form?) or close?
        // If simply typing, Enter might mean "I'm done typing"
        isOpen = false;
        input?.blur();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      isOpen = false;
      highlightedIndex = -1;
      input?.blur();
    }
  }

  async function scrollToHighlighted() {
    await tick();
    if (listElement && highlightedIndex >= 0) {
      const optionEl = listElement.children[highlightedIndex] as HTMLElement;
      if (optionEl && typeof optionEl.scrollIntoView === "function") {
        // Simple scrollIntoView or manual calculation?
        // scrollIntoView({ block: 'nearest' }) is usually good.
        optionEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
  }
</script>

<div class="relative w-full">
  <input
    {...rest}
    bind:this={input}
    type="text"
    bind:value
    {placeholder}
    {disabled}
    class={inputClass}
    oninput={handleInput}
    onfocus={handleFocus}
    onblur={handleBlur}
    onkeydown={handleKeydown}
    aria-label={label ?? placeholder}
    role="combobox"
    aria-autocomplete="list"
    aria-expanded={isOpen}
    aria-controls="{uid}-list"
    aria-activedescendant={highlightedIndex >= 0
      ? `${uid}-option-${highlightedIndex}`
      : undefined}
  />

  {#if isOpen && filteredOptions.length > 0}
    <div
      bind:this={listElement}
      transition:slide={{ duration: 150 }}
      style={fixedStyle}
      use:toBody={fixed}
      class="{ui.popover} z-50 max-h-40 overflow-y-auto {fixed
        ? ''
        : 'absolute left-0 right-0 mt-1'}"
      role="listbox"
      id="{uid}-list"
    >
      {#each filteredOptions as option, index}
        <div
          role="option"
          tabindex="-1"
          id="{uid}-option-{index}"
          aria-selected={index === highlightedIndex}
          class="w-full text-left px-3 py-1.5 text-sm cursor-pointer
            {index === highlightedIndex
            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-100'
            : 'hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-neutral-700 dark:text-neutral-300'}"
          onmousedown={(e) => {
            e.preventDefault();
            selectOption(option);
          }}
        >
          {option}
        </div>
      {/each}
    </div>
  {/if}
</div>
