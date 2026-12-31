<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { onMount } from "svelte";
  import { modalFocus } from "../../actions/modalFocus";
  import {
    setConfirmDialog,
    type ConfirmOptions,
  } from "../../../utils/confirm";
  import { ui } from "../../ui";

  let request = $state<
    (ConfirmOptions & { message: string; done: (ok: boolean) => void }) | null
  >(null);

  function answer(ok: boolean) {
    request?.done(ok);
    request = null;
  }

  onMount(() => {
    setConfirmDialog((message, options) => {
      answer(false);
      return new Promise((done) => (request = { ...options, message, done }));
    });
    return () => setConfirmDialog();
  });
</script>

{#if request}
  <div
    use:modalFocus={() => answer(false)}
    class="{ui.overlay} z-[2200]"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="confirm-title"
    aria-describedby="confirm-message"
  >
    <div class="{ui.dialog} w-full max-w-md p-6">
      <h2 id="confirm-title" class="{ui.title} mb-3">
        {request.title ?? "Are you sure?"}
      </h2>
      <p
        id="confirm-message"
        class="mb-6 whitespace-pre-line break-words text-sm text-neutral-600 dark:text-neutral-300"
      >
        {request.message}
      </p>
      <div class="flex justify-end gap-3">
        <button
          data-autofocus
          class={ui.btn.ghost}
          onclick={() => answer(false)}
        >
          Cancel
        </button>
        <button
          class={request.danger ? ui.btn.danger : ui.btn.primary}
          onclick={() => answer(true)}
        >
          {request.confirmLabel ?? "Continue"}
        </button>
      </div>
    </div>
  </div>
{/if}
