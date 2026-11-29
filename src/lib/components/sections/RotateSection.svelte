<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import SequenceItemCard from "./SequenceItemCard.svelte";
  import type {
    ActionDefinition,
    SequenceRotateItem,
    SequenceItem,
  } from "../../../types/index";
  import {
    isRotateLinked,
    handleRotateRename,
    updateLinkedRotations,
    otherStepNames,
    linkedStepNote,
  } from "../../../utils/pointLinking";
  import { ClockIcon } from "../icons";
  import { ui } from "../../ui";

  interface Props {
    rotate: SequenceRotateItem;
    sequence: SequenceItem[];
    collapsed?: boolean;
    onRemove: () => void;
    onAddAction?: (def: ActionDefinition) => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    canMoveUp?: boolean;
    canMoveDown?: boolean;
    recordChange?: () => void;
  }

  let {
    rotate,
    sequence = $bindable(),
    collapsed = $bindable(false),
    recordChange,
    onRemove,
    onAddAction,
    onMoveUp,
    onMoveDown,
    canMoveUp,
    canMoveDown,
  }: Props = $props();

  let linked = $derived(isRotateLinked(sequence, rotate.id));

  function setDegrees(e: Event & { currentTarget: HTMLInputElement }) {
    const degrees = Number.parseFloat(e.currentTarget.value);
    if (!Number.isNaN(degrees)) {
      const updated = sequence.map((s) =>
        s.kind === "rotate" && s.id === rotate.id ? { ...s, degrees } : s,
      );
      // Turns with the same name share their heading.
      sequence = linked ? updateLinkedRotations(updated, rotate.id) : updated;
    }
    recordChange?.();
  }
</script>

<SequenceItemCard
  item={rotate}
  bind:sequence
  bind:collapsed
  label="Rotate"
  accent="pink"
  onRename={(name) =>
    (sequence = handleRotateRename(sequence, rotate.id, name))}
  nameOptions={otherStepNames(sequence, "rotate", rotate.name)}
  linkedNote={linkedStepNote(sequence, rotate) || null}
  {recordChange}
  {onRemove}
  {onAddAction}
  {onMoveUp}
  {onMoveDown}
  {canMoveUp}
  {canMoveDown}
>
  <div class="space-y-2">
    <label for="rotate-heading-{rotate.id}" class="{ui.heading} block">
      Heading (deg)
    </label>
    <div class="relative">
      <ClockIcon
        className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-neutral-500 dark:text-neutral-400"
      />
      <input
        id="rotate-heading-{rotate.id}"
        class="{ui.inputSm} w-full pl-9 pr-2"
        type="number"
        step="any"
        value={rotate.degrees}
        onchange={setDegrees}
        onclick={(e) => e.stopPropagation()}
        disabled={rotate.locked}
      />
    </div>
  </div>
</SequenceItemCard>
