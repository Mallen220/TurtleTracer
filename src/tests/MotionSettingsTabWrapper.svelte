<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<!-- Holds the settings the Motion tab and the robot code card edit, so tests can read them back. -->
<script lang="ts">
  import { untrack } from "svelte";
  import RobotCodeCard from "../lib/components/settings/tabs/RobotCodeCard.svelte";
  import MotionSettingsTab from "../lib/components/settings/tabs/MotionSettingsTab.svelte";
  import { DEFAULT_SETTINGS } from "../config/defaults";
  import type { Settings } from "../types";

  let {
    initial = {},
    searchQuery = "",
  }: { initial?: Partial<Settings>; searchQuery?: string } = $props();

  let settings = $state({ ...DEFAULT_SETTINGS, ...untrack(() => initial) });

  export const getSettings = () => $state.snapshot(settings) as Settings;
</script>

<RobotCodeCard bind:settings {searchQuery} />
<MotionSettingsTab bind:settings {searchQuery} />
