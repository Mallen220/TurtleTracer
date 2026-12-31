<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { imageToBase64 } from "../../../../utils/file";
  import { settingsEditor, type SettingsTabProps } from "../settingsEditor";
  import SettingsItem from "../../dialogs/SettingsItem.svelte";
  import { DEFAULT_SETTINGS } from "../../../../config/defaults";
  import RobotProfileManager from "../../settings/RobotProfileManager.svelte";
  import RobotCodeCard from "./RobotCodeCard.svelte";
  import RobotFeaturesEditor from "../RobotFeaturesEditor.svelte";
  import { notification } from "../../../../stores";
  import { CloseIcon, RobotPlaceholderIcon } from "../../icons";
  import { ui } from "../../../ui";

  type Props = SettingsTabProps;

  let { settings = $bindable(), searchQuery }: Props = $props();

  const { set, setNumber, resettable } = settingsEditor(
    () => settings,
    (next) => (settings = next),
  );

  function handleImageError(e: Event) {
    const target = e.target as HTMLImageElement;
    target.src = "/robot.png";
  }

  async function handleImageUpload(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      set("robotImage", await imageToBase64(file));
      notification.set({
        message: "Robot image updated!",
        type: "success",
        timeout: 3000,
      });
    } catch (error) {
      notification.set({
        message: "Error loading image: " + (error as Error).message,
        type: "error",
      });
    }
  }
</script>

<div class="section-container mb-8">
  {#if searchQuery}
    <h4 class="{ui.heading} mb-4 border-b pb-1">Robot</h4>
  {/if}

  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <SettingsItem
      label="Robot Length (in)"
      {...resettable("rLength")}
      description="Length of the robot base"
      {searchQuery}
      forId="robot-length"
    >
      <input
        id="robot-length"
        type="number"
        value={settings.rLength}
        oninput={(e) =>
          set("rLength", Number.parseFloat(e.currentTarget.value) || 0)}
        min="1"
        max="36"
        step="0.5"
        onchange={(e) => setNumber("rLength", e.currentTarget.value, 1, 36)}
        class="{ui.input} w-full"
      />
    </SettingsItem>
    <SettingsItem
      label="Robot Width (in)"
      {...resettable("rWidth")}
      description="Width of the robot base"
      {searchQuery}
      forId="robot-width"
    >
      <input
        id="robot-width"
        type="number"
        value={settings.rWidth}
        oninput={(e) =>
          set("rWidth", Number.parseFloat(e.currentTarget.value) || 0)}
        min="1"
        max="36"
        step="0.5"
        onchange={(e) => setNumber("rWidth", e.currentTarget.value, 1, 36)}
        class="{ui.input} w-full"
      />
    </SettingsItem>
  </div>

  <h4 class="{ui.heading} mb-4 border-b pb-1">Path checks</h4>

  <SettingsItem
    label="Disable Validation"
    {...resettable("validationDisabled")}
    description="Turn off all path validation"
    {searchQuery}
    layout="row"
  >
    <input
      type="checkbox"
      checked={settings.validationDisabled}
      onchange={(e) => set("validationDisabled", e.currentTarget.checked)}
      class={ui.checkbox}
    />
  </SettingsItem>

  {#if !settings.validationDisabled}
    <SettingsItem
      label="Safety Margin (in)"
      {...resettable("safetyMargin")}
      description="Gap kept between the robot and walls or obstacles."
      details="Setting this to 1.25 respects the thickness of field walls. Setting it to 0 lets the robot go right to the edge."
      {searchQuery}
      forId="safety-margin"
    >
      <input
        id="safety-margin"
        type="number"
        value={settings.safetyMargin}
        oninput={(e) =>
          set("safetyMargin", Number.parseFloat(e.currentTarget.value) || 0)}
        min="0"
        max="24"
        step="0.5"
        onchange={(e) =>
          setNumber("safetyMargin", e.currentTarget.value, 0, 24)}
        class="{ui.input} w-full"
      />
    </SettingsItem>

    <SettingsItem
      label="Validate Field Boundaries"
      {...resettable("validateFieldBoundaries")}
      description="Warn if robot exits the field"
      {searchQuery}
      layout="row"
    >
      <input
        type="checkbox"
        checked={settings.validateFieldBoundaries}
        onchange={(e) =>
          set("validateFieldBoundaries", e.currentTarget.checked)}
        class={ui.checkbox}
      />
    </SettingsItem>

    <SettingsItem
      label="Continuous Validation"
      {...resettable("continuousValidation")}
      description="Show validation issues as you work"
      {searchQuery}
      layout="row"
    >
      <input
        type="checkbox"
        checked={settings.continuousValidation}
        onchange={(e) => set("continuousValidation", e.currentTarget.checked)}
        class={ui.checkbox}
      />
    </SettingsItem>
  {/if}

  <SettingsItem
    label="Restrict Dragging"
    {...resettable("restrictDraggingToField")}
    description="Keep points inside field bounds"
    {searchQuery}
    layout="row"
  >
    <input
      type="checkbox"
      checked={settings.restrictDraggingToField}
      onchange={(e) => set("restrictDraggingToField", e.currentTarget.checked)}
      class={ui.checkbox}
    />
  </SettingsItem>

  {#if settings.restrictDraggingToField}
    <SettingsItem
      label="Start Wall Inset (in)"
      {...resettable("startWallInset")}
      description="How far the start point sits in from the field edge."
      details="This is the width of the wall's black border. The start may touch it. Use 0 for fields without a border."
      {searchQuery}
      forId="start-wall-inset"
    >
      <input
        id="start-wall-inset"
        type="number"
        value={settings.startWallInset}
        oninput={(e) =>
          set("startWallInset", Number.parseFloat(e.currentTarget.value) || 0)}
        min="0"
        max="12"
        step="0.25"
        onchange={(e) =>
          setNumber("startWallInset", e.currentTarget.value, 0, 12)}
        class="{ui.input} w-full"
      />
    </SettingsItem>
  {/if}

  <SettingsItem
    label="Robot Profiles"
    description="Save and load robot configurations"
    {searchQuery}
    section
  >
    <RobotProfileManager
      {settings}
      onSettingsChange={() => (settings = { ...settings })}
    />
  </SettingsItem>

  <SettingsItem
    label="Robot Image"
    isModified={settings.robotImage !== DEFAULT_SETTINGS.robotImage ||
      settings.robotDriveType !== DEFAULT_SETTINGS.robotDriveType ||
      settings.showRobotArrows !== DEFAULT_SETTINGS.showRobotArrows}
    onReset={() => {
      settings = {
        ...settings,
        robotImage: DEFAULT_SETTINGS.robotImage,
        robotDriveType: DEFAULT_SETTINGS.robotDriveType,
        showRobotArrows: DEFAULT_SETTINGS.showRobotArrows,
      };
    }}
    description="Upload a custom image for your robot"
    {searchQuery}
    section
  >
    <div
      class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1"
    >
      Robot Image
      <div
        class="text-xs text-neutral-500 dark:text-neutral-400 font-normal mt-0.5"
      >
        Upload a custom image for your robot
      </div>
    </div>
    <div class="{ui.well} flex flex-col items-center gap-3 p-4">
      <!-- Image Preview & Controls -->
      <div
        class="relative w-24 h-24 border-2 border-neutral-300 dark:border-neutral-600 rounded-md overflow-hidden bg-white dark:bg-neutral-900"
      >
        {#if settings.robotImage && settings.robotImage !== "none"}
          <img
            src={settings.robotImage}
            alt="Robot Preview"
            class="w-full h-full object-contain"
            onerror={(e) => {
              console.error("Failed to load robot image:", settings.robotImage);
              handleImageError(e);
            }}
          />
        {:else}
          <!-- show the green square with directional arrows when no-image mode is active -->
          <div class="w-full h-full flex items-center justify-center">
            <RobotPlaceholderIcon className="w-[80%] h-[80%] text-green-600" />
          </div>
        {/if}
        {#if settings.robotImage && settings.robotImage !== "/robot.png" && settings.robotImage !== "none"}
          <button
            onclick={() => set("robotImage", "/robot.png")}
            class="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
          >
            <CloseIcon className="size-3" />
          </button>
        {/if}
      </div>
      <div class="text-center text-xs text-neutral-500 dark:text-neutral-400">
        {#if settings.robotImage === "none"}
          <p>No robot image selected (default)</p>
        {:else if settings.robotImage && settings.robotImage !== "/robot.png"}
          <p class="font-medium">
            {#if settings.robotImage === "/JefferyThePotato.png"}
              🥔 Jeffery the Potato Active! 🥔
            {:else}
              Custom Image Loaded
            {/if}
          </p>
        {:else}
          <p>Using lightweight default image</p>
        {/if}
      </div>
      <div class="flex flex-wrap justify-center gap-2 w-full">
        <input
          id="robot-image-input"
          type="file"
          accept="image/*"
          class="hidden"
          tabindex="-1"
          onchange={handleImageUpload}
        />
        <button
          onclick={() => set("robotImage", "none")}
          class={settings.robotImage === "none"
            ? ui.btnSm.primary
            : ui.btnSm.secondary}
          aria-pressed={settings.robotImage === "none"}
        >
          No Image (Recommended)
        </button>
        <button
          onclick={() => set("robotImage", "/robot.png")}
          class={ui.btnSm.secondary}
          disabled={!settings.robotImage ||
            settings.robotImage === "/robot.png"}
        >
          Lightweight Image
        </button>
        <button
          onclick={() => set("robotImage", "/JefferyThePotato.png")}
          class="{ui.btnSm.warning} potato-tooltip overflow-hidden relative"
          style="background-image: linear-gradient(45deg, #713f12 25%, #854d0e 25%, #854d0e 50%, #713f12 50%, #713f12 75%, #854d0e 75%, #854d0e 100%); background-size: 20px 20px;"
        >
          <span>🥔</span> Use Potato Robot
        </button>
        <button
          onclick={() => set("robotImage", "turtle")}
          class={ui.btnSm.secondary}
        >
          🐢 Use Turtle Robot
        </button>
        <button
          onclick={() => document.getElementById("robot-image-input")?.click()}
          class={ui.btnSm.primary}
        >
          Upload Custom
        </button>
      </div>

      {#if settings.robotImage === "none" || !settings.robotImage}
        <div
          class="w-full border-t border-neutral-300 dark:border-neutral-700 pt-3 mt-1"
        >
          <p
            id="drive-train-label"
            class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1"
          >
            Drive Train Visualization
          </p>
          <div
            role="group"
            aria-labelledby="drive-train-label"
            class="flex gap-2"
          >
            <button
              class={ui.choice(settings.robotDriveType === "holonomic")}
              onclick={() => set("robotDriveType", "holonomic")}
            >
              Holonomic
            </button>
            <button
              class={ui.choice(settings.robotDriveType === "swerve")}
              onclick={() => set("robotDriveType", "swerve")}
            >
              Swerve
            </button>
          </div>
        </div>
        <div
          class="w-full flex justify-between items-center mt-3 pt-3 border-t border-neutral-200 dark:border-neutral-700"
        >
          <div>
            <p
              class="text-sm font-medium text-neutral-700 dark:text-neutral-300"
            >
              Show Wheel Arrows
            </p>
            <p class="text-xs text-neutral-500 dark:text-neutral-400">
              Display arrows indicating wheel speeds/directions based on drive
              train type
            </p>
          </div>
          <input
            type="checkbox"
            aria-label="Show wheel arrows"
            checked={settings.showRobotArrows}
            onchange={(e) => set("showRobotArrows", e.currentTarget.checked)}
            class={ui.checkbox}
          />
        </div>
      {/if}

      <div
        class="w-full mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-700"
      >
        <p
          class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1"
        >
          Robot Features
        </p>
        <p class="text-xs text-neutral-500 dark:text-neutral-400 mb-2">
          Add custom shapes to represent intakes or scoring mechanisms.
        </p>
        <RobotFeaturesEditor
          {settings}
          onSettingsChange={() => (settings = { ...settings })}
        />
      </div>
    </div>
  </SettingsItem>

  {#if settings.robotImage && settings.robotImage !== "/robot.png" && settings.robotImage !== "none"}
    <div class="space-y-2">
      <SettingsItem
        label="Show Fake Heading Arrow"
        {...resettable("showFakeHeadingArrow")}
        description="Draws an arrow showing which way a custom image faces"
        {searchQuery}
        layout="row"
      >
        <input
          type="checkbox"
          checked={settings.showFakeHeadingArrow}
          onchange={(e) => set("showFakeHeadingArrow", e.currentTarget.checked)}
          class={ui.checkbox}
        />
      </SettingsItem>

      {#if settings.showFakeHeadingArrow}
        <SettingsItem
          label="Heading Arrow Color"
          {...resettable("fakeHeadingArrowColor")}
          description="Color of the fake heading arrow"
          {searchQuery}
          layout="row"
        >
          <input
            type="color"
            value={settings.fakeHeadingArrowColor}
            oninput={(e) => set("fakeHeadingArrowColor", e.currentTarget.value)}
            class="w-8 h-8 rounded border border-neutral-300 dark:border-neutral-600 cursor-pointer p-0"
          />
        </SettingsItem>
      {/if}
    </div>
  {/if}

  <RobotCodeCard bind:settings {searchQuery} />
</div>
