<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { SpinnerIcon } from "../icons/index";

  interface Props {
    color?: string;
    showText?: boolean;
    text?: string;
  }

  let {
    color = "text-emerald-600 dark:text-emerald-400",
    showText = true,
    text = "Loading...",
  }: Props = $props();
</script>

<div class="flex flex-col items-center justify-center gap-2">
  <SpinnerIcon className={`size-4 animate-spin ${color}`} />
  {#if showText}
    <span class="text-sm text-neutral-500 dark:text-neutral-400 font-medium"
      >{text}</span
    >
  {/if}
</div>
