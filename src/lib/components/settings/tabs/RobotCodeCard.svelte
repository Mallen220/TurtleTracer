<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<!-- What Turtle Tracer knows about the robot's Pedro code, and ways to match it. -->
<script lang="ts">
  import SettingsItem from "../../dialogs/SettingsItem.svelte";
  import { settingsEditor, type SettingsTabProps } from "../settingsEditor";
  import { currentDirectoryStore } from "../../../../stores";
  import { isBrowser } from "../../../../utils/platform";
  import { get } from "svelte/store";
  import { robotProject, refreshRobotProject } from "../../../robotProject";
  import { projectSuggestions } from "../../../../utils/robotProject";
  import { QUICKSTART_CONSTANTS } from "../../../exporters/pedroConstants";
  import { ui } from "../../../ui";

  type Props = SettingsTabProps;

  let { settings = $bindable(), searchQuery }: Props = $props();

  const { set, resettable } = settingsEditor(
    () => settings,
    (next) => (settings = next),
  );

  const VALUE_IDS = ["motionValues", "handoverBrakes"];
  let suggestions = $derived(projectSuggestions($robotProject, settings));
  let valueSuggestions = $derived(
    suggestions.filter((s) => VALUE_IDS.includes(s.id)),
  );
  let otherSuggestions = $derived(
    suggestions.filter((s) => !VALUE_IDS.includes(s.id)),
  );
</script>

<h4 class="{ui.heading} mt-8 mb-4 border-b pb-1">Your robot's code</h4>

{#if searchQuery === "" || "robot project detected constants".includes(searchQuery.toLowerCase())}
  <div
    class="mb-4 text-xs text-neutral-600 dark:text-neutral-400 space-y-2"
    data-testid="robot-project"
  >
    {#if $robotProject}
      <p>
        Read from the project at
        <code class="break-all">{$robotProject.root}</code>, so the code Turtle
        Tracer writes matches it.
      </p>
      <ul class="space-y-1">
        <li>
          Pedro constants:
          {#if $robotProject.constants}
            <code>{$robotProject.constants.qualifiedName}</code
            >{#if $robotProject.constants.followerFactory}, follower from
              <code>{$robotProject.constants.followerFactory}(hardwareMap)</code
              >{/if}
          {:else}
            not found, so Pedro's quickstart is assumed
          {/if}
        </li>
        <li>
          Pedro Pathing:
          {$robotProject.pedroDependency ?? "not found in the build files"}
        </li>
        {#if $robotProject.commandLibrary}
          <li>Command library: {$robotProject.commandLibrary}</li>
        {/if}
      </ul>
      {#each valueSuggestions as suggestion (suggestion.id)}
        <p>
          {suggestion.label}: the project has {suggestion.found}; your setting
          is {suggestion.current}.
        </p>
      {/each}
      {#if valueSuggestions.length > 0}
        <button
          type="button"
          class={ui.btnSm.primary}
          onclick={() =>
            (settings = {
              ...settings,
              ...Object.assign({}, ...valueSuggestions.map((s) => s.patch)),
            })}
        >
          Use my robot's values
        </button>
      {/if}
      {#each otherSuggestions as suggestion (suggestion.id)}
        <div
          class="flex items-center justify-between gap-2 rounded border border-neutral-200 dark:border-neutral-700 p-2"
        >
          <span>
            {suggestion.label}: the project has {suggestion.found}; your setting
            is {suggestion.current}.
          </span>
          <button
            type="button"
            class={ui.btnSm.accentSoft}
            onclick={() => (settings = { ...settings, ...suggestion.patch })}
          >
            Use the project's
          </button>
        </div>
      {/each}
    {:else if isBrowser}
      <p>The desktop app reads your robot project to match its code.</p>
    {:else}
      <p>
        No robot project found: open a paths folder inside an FTC project (a
        folder with TeamCode in it).
      </p>
    {/if}
    {#if !isBrowser}
      <button
        type="button"
        class={ui.btnSm.secondary}
        onclick={() => refreshRobotProject(get(currentDirectoryStore))}
      >
        Look again
      </button>
    {/if}
  </div>
{/if}

<SettingsItem
  label="Pedro Constants Class"
  {...resettable("pedroConstantsClass")}
  description="The class your code gets its Follower from."
  details="Exported code imports this class for the Follower and its settings. Leave it empty to use the one found in your robot project."
  {searchQuery}
  layout="col"
>
  <input
    type="text"
    value={settings.pedroConstantsClass ?? ""}
    oninput={(e) => set("pedroConstantsClass", e.currentTarget.value)}
    class="{ui.input} w-full font-mono"
    placeholder={$robotProject?.constants?.qualifiedName ??
      QUICKSTART_CONSTANTS.qualifiedName}
  />
</SettingsItem>

<SettingsItem
  label="Follower Factory Method"
  {...resettable("pedroFollowerFactory")}
  description="The method on that class that builds the Follower."
  details="Leave it empty to use the one found in your robot project."
  {searchQuery}
  layout="col"
>
  <input
    type="text"
    value={settings.pedroFollowerFactory ?? ""}
    oninput={(e) => set("pedroFollowerFactory", e.currentTarget.value)}
    class="{ui.input} w-full font-mono"
    placeholder={$robotProject?.constants?.followerFactory ??
      QUICKSTART_CONSTANTS.followerFactory}
  />
</SettingsItem>
