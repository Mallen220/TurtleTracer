<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import StrategySheetPreview from "../lib/components/dialogs/StrategySheetPreview.svelte";
  import type { Point, Line, SequenceItem, Settings } from "../types";

  interface Props {
    isOpen?: boolean;
    startPoint: Point;
    lines: Line[];
    sequence: SequenceItem[];
    settings: Settings;
    timePrediction: any;
  }

  let {
    isOpen = $bindable(false),
    startPoint,
    lines,
    sequence,
    settings,
    timePrediction,
  }: Props = $props();

  export function getIsOpen() {
    return isOpen;
  }
</script>

<StrategySheetPreview
  bind:isOpen
  {startPoint}
  {lines}
  {sequence}
  {settings}
  {timePrediction}
/>
