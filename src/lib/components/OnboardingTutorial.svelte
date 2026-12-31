<!-- Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0. -->
<script lang="ts">
  import { driver, type DriveStep } from "driver.js";
  import "driver.js/dist/driver.css";
  import { startTutorial } from "../../stores";
  import { settingsStore } from "../projectStore";
  import { get } from "svelte/store";

  interface Props {
    whatsNewOpen?: boolean;
    isLoaded?: boolean;
    ontutorialComplete?: () => void;
  }

  let {
    whatsNewOpen = false,
    isLoaded = false,
    ontutorialComplete,
  }: Props = $props();

  let isFirstRun = $state(false);

  const steps: DriveStep[] = [
    {
      element: "#field-container-anchor",
      popover: {
        title: "Welcome to Turtle Tracer!",
        description:
          "Plan your robot's autonomous on this field. Double-click to add points.",
        side: "bottom",
        align: "center",
      },
    },
    {
      element: "#tab-switcher",
      popover: {
        title: "Edit Modes",
        description:
          "<b>Paths</b> edits the route, <b>Field</b> holds obstacles, and <b>Table</b> shows the numbers. The link icon between two paths chains them.",
        side: "left",
        align: "start",
      },
    },
    {
      element: "#playback-controls",
      popover: {
        title: "Simulation Timeline",
        description: "Press play to watch the robot drive your route.",
        side: "top",
        align: "center",
      },
    },
    {
      element: "#export-project-btn",
      popover: {
        title: "Export Code",
        description:
          'Turn the route into Java or Kotlin for your TeamCode folder, or run the <code>.turt</code> file with <a href="https://www.turtletracer.com/turtle-tracer-lib/installation/" target="_blank" rel="noopener noreferrer" style="text-decoration: underline;">TurtleTracerLib</a>.',
        side: "bottom",
        align: "end",
      },
    },
  ];

  // Use a customized theme for the driver.js overlay
  const driverObj = driver({
    popoverClass: "driverjs-theme",
    showProgress: true,
    animate: true,
    allowClose: true,
    doneBtnText: "Done",
    nextBtnText: "Next",
    prevBtnText: "Previous",
    steps,
    onDestroyStarted: () => {
      if (driverObj.isActive()) {
        driverObj.destroy();
      }
      // Reset store so it can be triggered again later
      startTutorial.set(false);

      // If this was the initial first-run tutorial, trigger the "What's New" / Docs
      if (isFirstRun) {
        isFirstRun = false;
        ontutorialComplete?.();
      }
    },
  });

  $effect(() => {
    if ($startTutorial) {
      if (!driverObj.isActive()) {
        driverObj.drive();
        settingsStore.update((s) => ({ ...s, hasSeenOnboarding: true }));
      }
    }
  });

  $effect(() => {
    if (isLoaded && !whatsNewOpen) {
      if (!$settingsStore.hasSeenOnboarding && !$startTutorial) {
        // Small delay to ensure UI is ready
        setTimeout(() => {
          if (!get(settingsStore).hasSeenOnboarding && !whatsNewOpen) {
            isFirstRun = true;
            startTutorial.set(true);
          }
        }, 1000);
      }
    }
  });
</script>

<style>
  :global(.driver-popover.driverjs-theme) {
    background-color: #ffffff;
    color: #000000;
  }
  :global(.dark .driver-popover.driverjs-theme) {
    background-color: #1f2937;
    color: #ffffff;
  }
  :global(.dark .driver-popover.driverjs-theme .driver-popover-description),
  :global(.dark .driver-popover.driverjs-theme .driver-popover-title) {
    color: #ffffff;
  }
</style>
