<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { settingsEditor, type SettingsTabProps } from "../settingsEditor";
  import SettingsItem from "../../dialogs/SettingsItem.svelte";
  import NumberSetting from "./NumberSetting.svelte";
  import { DEFAULT_SETTINGS } from "../../../../config/defaults";
  import { MIN_TRANSLATIONAL_P } from "../../../../utils/timeCalculator/chainRecovery";
  import TranslationalPPreview from "./TranslationalPPreview.svelte";
  import PedroConstantsPaste from "./PedroConstantsPaste.svelte";
  import { robotProject } from "../../../robotProject";
  import { ui } from "../../../ui";

  type Props = SettingsTabProps;

  let { settings = $bindable(), searchQuery }: Props = $props();

  const { set, resettable } = settingsEditor(
    () => settings,
    (next) => (settings = next),
  );

  let angularVelocityUnit = $state<"rad" | "deg">("deg");

  let angularVelocityDisplay = $derived(
    settings
      ? angularVelocityUnit === "rad"
        ? settings.aVelocity / Math.PI
        : (settings.aVelocity * 180) / Math.PI
      : 1,
  );

  let maxAngularAccelerationDisplay = $derived(
    settings
      ? angularVelocityUnit === "rad"
        ? (settings.maxAngularAcceleration ?? 0)
        : ((settings.maxAngularAcceleration ?? 0) * 180) / Math.PI
      : 0,
  );

  const toRadians = (deg: number) => (deg * Math.PI) / 180;

  // In "rad" mode the angular velocity is shown in multiples of π.
  function handleAngularVelocityInput(e: Event) {
    const val = Number.parseFloat((e.target as HTMLInputElement).value);
    if (Number.isNaN(val)) return;
    set(
      "aVelocity",
      angularVelocityUnit === "rad" ? val * Math.PI : toRadians(val),
    );
  }

  function handleAngularVelocityChange(e: Event) {
    if ((e.target as HTMLInputElement).value === "") {
      set("aVelocity", DEFAULT_SETTINGS.aVelocity);
    } else {
      handleAngularVelocityInput(e);
    }
  }

  function handleMaxAngularAccelerationInput(e: Event) {
    const parsed = Number.parseFloat((e.target as HTMLInputElement).value);
    const val = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    set(
      "maxAngularAcceleration",
      angularVelocityUnit === "rad" ? val : toRadians(val),
    );
  }
</script>

<div class="section-container mb-8">
  {#if searchQuery}
    <h4 class="{ui.heading} mb-4 border-b pb-1">Motion</h4>
  {/if}

  {#if searchQuery === "" || "paste import constants file pedro".includes(searchQuery.toLowerCase())}
    <PedroConstantsPaste bind:settings startOpen={!$robotProject} />
  {/if}

  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <NumberSetting
      bind:settings
      name="xVelocity"
      label="Forward Velocity (in/s)"
      description="How fast the robot drives straight ahead."
      details="Measure it by driving the robot straight forward at full power. Only the ratio to Strafe Velocity matters: the simulation slows the robot as its travel direction turns away from its heading, and Max Velocity stays the cap. Equal values turn this off. Pedro: maxAchievableForwardVelocity."
      {searchQuery}
      id="x-velocity"
    />
    <NumberSetting
      bind:settings
      name="yVelocity"
      label="Strafe Velocity (in/s)"
      description="How fast the robot drives sideways."
      details="Measure it by driving the robot sideways at full power. Usually lower than forward on mecanum. Set it equal to Forward Velocity to make every direction equally fast. Pedro: maxAchievableStrafeVelocity."
      {searchQuery}
      id="y-velocity"
    />
  </div>

  <NumberSetting
    bind:settings
    name="maxVelocity"
    label="Max Velocity (in/s)"
    description="The speed cap for every path."
    details="Paths never go faster than this, and Path Statistics warns when a path reaches it. Use your Pedro maxVelocityConstraint, or your Forward Velocity if you didn't set one. A path's own Max Speed can go lower but not higher."
    {searchQuery}
    id="max-velocity"
  />

  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <NumberSetting
      bind:settings
      name="maxAcceleration"
      label="Max Acceleration (in/s²)"
      description="How fast the robot gains speed, in in/s²."
      details="Roughly top speed ÷ the time the robot takes to reach it. Pedro: maxAccelerationConstraint. Also sets the turning acceleration if Max Angular Acceleration is 0, and the sideways limit on bends when Friction gives less."
      {searchQuery}
      id="max-acceleration"
    />
    <NumberSetting
      bind:settings
      name="maxDeceleration"
      label="Max Deceleration (in/s²)"
      description="How fast the robot slows when it brakes, in in/s²."
      details="Pedro: maxDecelerationConstraint. Otherwise the Telemetry tab can measure it from your robot's stops. Don't use naturalForwardDeceleration: that is coasting with no power, far slower than braking. Ignored if you fill in Braking Distance."
      {searchQuery}
      id="max-deceleration"
    />
  </div>

  <SettingsItem
    label="Angular Velocity"
    details="The fastest the robot turns. It limits turns in place and how fast it can rotate while driving. The π / deg toggle only changes the units. 1 π rad/s is 180°/s."
    {...resettable("aVelocity")}
    {searchQuery}
    forId="angular-velocity"
  >
    <div class="flex justify-between items-center mb-1">
      <div class="text-xs text-neutral-500 dark:text-neutral-400">
        {angularVelocityUnit === "rad"
          ? "Multiplier of π radians per second"
          : "Degrees per second"}
      </div>
      <div class={ui.tabList}>
        <button
          class={ui.tab(angularVelocityUnit === "rad")}
          onclick={() => (angularVelocityUnit = "rad")}>π rad/s</button
        >
        <button
          class={ui.tab(angularVelocityUnit === "deg")}
          onclick={() => (angularVelocityUnit = "deg")}>deg/s</button
        >
      </div>
    </div>
    <input
      id="angular-velocity"
      type="number"
      value={Number(angularVelocityDisplay.toFixed(3))}
      min="0"
      step={angularVelocityUnit === "rad" ? 0.1 : 10}
      oninput={handleAngularVelocityInput}
      onchange={handleAngularVelocityChange}
      class="{ui.input} w-full"
    />
  </SettingsItem>

  <SettingsItem
    label={`Max Angular Acceleration (${angularVelocityUnit === "rad" ? "rad/s²" : "deg/s²"})`}
    description="How fast the turn speeds up and slows down."
    details="At 0, the simulation uses Max Acceleration ÷ half the robot width. Set a number only if your robot spins up faster or slower than that."
    {searchQuery}
    forId="max-angular-acceleration"
  >
    <input
      id="max-angular-acceleration"
      type="number"
      value={Number((maxAngularAccelerationDisplay ?? 0).toFixed(2))}
      min="0"
      step={angularVelocityUnit === "rad" ? 0.1 : 10}
      oninput={handleMaxAngularAccelerationInput}
      class="{ui.input} w-full"
    />
  </SettingsItem>

  <NumberSetting
    bind:settings
    name="kFriction"
    label="Friction Coefficient"
    description="How much sideways force the tires hold before slipping."
    details="The sideways acceleration limit is this × 386 in/s². Past it the robot runs wide on bends and Path Statistics shows a wheel-slip warning. If that limit comes out below Max Acceleration, Max Acceleration is used instead. 0 turns the check off."
    {searchQuery}
    id="friction-coefficient"
    step={0.1}
  />

  <h4 class="{ui.heading} mt-8 mb-4 border-b pb-1">Path following</h4>

  <NumberSetting
    bind:settings
    name="pedroQuadraticBrakeForward"
    label="Handover Brake, Quadratic (forward)"
    description="Where chained paths hand over at corners."
    details="Your Pedro quadraticBrakeCoefficients, forward value (Pedro v3). In a chain, Pedro starts the next path once this model says the robot could stop before the corner. It affects only the handover point, not how the robot really stops (see Braking Distance). Left at 0, Braking Distance is used."
    {searchQuery}
    id="pedro-quadratic-brake-forward"
    step={0.0001}
  />

  <NumberSetting
    bind:settings
    name="pedroQuadraticBrakeStrafe"
    label="Handover Brake, Quadratic (strafe)"
    description="Same, for sideways travel."
    details="Your Pedro quadraticBrakeCoefficients, strafe value. Left at 0, the forward value is used."
    {searchQuery}
    id="pedro-quadratic-brake-strafe"
    step={0.0001}
  />

  <NumberSetting
    bind:settings
    name="pedroLinearBrakeForward"
    label="Handover Brake, Linear (forward)"
    description="Same model, the linear term."
    details="Your Pedro linearBrakeCoefficients, forward value. Used with the quadratic value above."
    {searchQuery}
    id="pedro-linear-brake-forward"
    step={0.001}
  />

  <NumberSetting
    bind:settings
    name="pedroLinearBrakeStrafe"
    label="Handover Brake, Linear (strafe)"
    description="Same, for sideways travel."
    details="Your Pedro linearBrakeCoefficients, strafe value. Left at 0, the forward value is used."
    {searchQuery}
    id="pedro-linear-brake-strafe"
    step={0.001}
  />

  <NumberSetting
    bind:settings
    name="pathSettleTime"
    label="Path Settle Time (s)"
    description="The longest Pedro holds at a path's end."
    details="Pedro treats a path as finished near its end, then holds there until the robot settles or this time runs out. This is its timeoutConstraint (0.1 s by default). The next path can start while the robot is still moving."
    {searchQuery}
    id="path-settle-time"
    step={0.01}
  />

  <NumberSetting
    bind:settings
    name="translationalP"
    label="Translational P"
    description="How strongly the simulation pulls the robot back onto the path."
    details="Higher is stiffer, with less drift at chained corners. This is not your Pedro kP. It is an effective stiffness, so the value that matches your robot is usually lower. The Telemetry tab can fit it from real corners. Range 0.01–1."
    {searchQuery}
    id="translational-p"
    min={MIN_TRANSLATIONAL_P}
    step={0.01}
  />

  {#if searchQuery === "" || "translational p".includes(searchQuery.toLowerCase())}
    <TranslationalPPreview {settings} />
  {/if}

  <SettingsItem
    label="Stop to Turn"
    {...resettable("stopToTurn")}
    description="Wait in place for the turn before each path, instead of turning while driving."
    details="Pedro turns while it drives, so leave this off unless your code stops first. When on, each heading change adds a stationary turn to the time."
    {searchQuery}
    layout="row"
    forId="stop-to-turn"
  >
    <input
      id="stop-to-turn"
      type="checkbox"
      checked={settings.stopToTurn}
      onchange={(e) => set("stopToTurn", e.currentTarget.checked)}
      class={ui.checkbox}
    />
  </SettingsItem>

  <details class="mt-4 group" open={searchQuery !== ""}>
    <summary
      class="cursor-pointer text-xs font-semibold uppercase text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors mb-3 list-none [&::-webkit-details-marker]:hidden"
    >
      Advanced braking
    </summary>
    <NumberSetting
      bind:settings
      name="brakingQuadratic"
      label="Braking Distance, Quadratic"
      description="How far the robot really takes to stop."
      details="Stopping distance (in) = quadratic × speed² + linear × speed, with speed in in/s. The Telemetry tab can measure both from your robot. Leave both at 0 to brake at Max Deceleration. This is how the robot actually stops. Pedro's own estimate goes in the Handover Brake settings."
      {searchQuery}
      id="braking-quadratic"
      step={0.0001}
    />

    <NumberSetting
      bind:settings
      name="brakingLinear"
      label="Braking Distance, Linear"
      description="The speed term of the stopping distance."
      details="Stopping distance = quadratic × speed² + linear × speed. The linear term dominates at low speeds."
      {searchQuery}
      id="braking-linear"
      step={0.001}
    />
  </details>
</div>
