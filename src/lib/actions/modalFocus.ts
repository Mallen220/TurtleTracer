// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard focus for a modal: moves into it, stays in it while tabbing, and
 * goes back to whatever opened it. `onEscape` also stops Esc from closing
 * anything underneath.
 */
export function modalFocus(node: HTMLElement, onEscape?: () => void) {
  const opener = document.activeElement as HTMLElement | null;
  node.tabIndex = -1;
  queueMicrotask(() => {
    if (node.contains(document.activeElement)) return;
    (node.querySelector<HTMLElement>("[data-autofocus]") ?? node).focus();
  });

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && onEscape) {
      e.stopPropagation();
      onEscape();
    }
    if (e.key !== "Tab") return;
    const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => el.checkVisibility?.() ?? true,
    );
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) return;
    const current = document.activeElement;
    const edge = e.shiftKey ? first : last;
    if (current !== edge && current !== node) return;
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }

  node.addEventListener("keydown", handleKeydown);
  return {
    destroy() {
      node.removeEventListener("keydown", handleKeydown);
      if (opener?.isConnected) opener.focus();
    },
  };
}
