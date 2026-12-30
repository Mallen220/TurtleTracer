// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
export type SidebarItemType = "system" | "setting" | "separator" | "spacer";

import type { Component } from "svelte";
import type { Settings } from "../types";

import {
  StarIcon,
  FolderIcon,
  PenIcon,
  PlusIcon,
  WrenchIcon,
  UndoIcon,
  RedoIcon,
  ClockIcon,
  ProtractorIcon,
  RulerIcon,
  GridIcon,
  OnionSkinIcon,
  ActivityIcon,
  LockIcon,
  FeedbackIcon,
  GithubIcon,
  DiscordIcon,
  ShowRobotIcon,
  ShowFakeHeadingArrowIcon,
  ValidateFieldBoundariesIcon,
  ContinuousValidationIcon,
  RestrictDraggingToFieldIcon,
  SmartSnappingIcon,
  ClipboardIcon,
  DownloadIcon,
  FollowRobotIcon,
  ShowTelemetryTabIcon,
  PresentationModeIcon,
  QuestionMarkIcon,
  PhotoIcon,
  ExportGifIcon,
  SearchIcon,
  KeyboardIcon,
  RobotPlaceholderIcon,
} from "../lib/components/icons";
import * as ICONS from "../lib/components/icons";

export interface SidebarItemConfig {
  id: string;
  label: string;
  type: SidebarItemType;
  settingKey?: keyof Settings; // e.g. "showRobotArrows"
  iconSvg?: string; // For auto-rendered 'setting' types (SVG markup)
  iconComponent?: Component; // Svelte component constructor for imported icons
  shortcutKey?: string; // to look up in keybindings
}

export const SIDEBAR_ITEMS: SidebarItemConfig[] = [
  // System items (rendered with custom logic in LeftSidebar)
  {
    id: "fileManager",
    label: "File Manager",
    type: "system",
    shortcutKey: "toggle-file-manager",
    iconComponent: FolderIcon,
  },
  {
    id: "keyboardShortcuts",
    label: "Keyboard Shortcuts",
    type: "system",
    shortcutKey: "show-help",
    iconComponent: KeyboardIcon,
  },
  {
    id: "commandPalette",
    label: "Command Palette",
    type: "system",
    shortcutKey: "toggle-command-palette",
    iconComponent: SearchIcon,
  },
  {
    id: "undo",
    label: "Undo",
    type: "system",
    shortcutKey: "undo",
    iconComponent: UndoIcon,
  },
  {
    id: "history",
    label: "History",
    type: "system",
    shortcutKey: "toggle-history",
    iconComponent: ClockIcon,
  },
  {
    id: "redo",
    label: "Redo",
    type: "system",
    shortcutKey: "redo",
    iconComponent: RedoIcon,
  },
  {
    id: "drawPath",
    label: "Draw Path",
    type: "system",
    shortcutKey: "toggle-draw",
    iconComponent: PenIcon,
  },
  {
    id: "ruler",
    label: "Ruler",
    type: "system",
    shortcutKey: "toggle-ruler",
    iconComponent: RulerIcon,
  },
  {
    id: "protractor",
    label: "Protractor",
    type: "system",
    shortcutKey: "toggle-protractor",
    iconComponent: ProtractorIcon,
  },
  {
    id: "grid",
    label: "Grid & Snap",
    type: "system",
    shortcutKey: "toggle-grid",
    iconComponent: GridIcon,
  },
  {
    id: "onionSkin",
    label: "Onion Skin",
    type: "system",
    shortcutKey: "toggle-onion",
    iconComponent: OnionSkinIcon,
  },
  {
    id: "velocityHeatmap",
    label: "Velocity Heatmap",
    type: "system",
    iconComponent: ActivityIcon,
  },
  {
    id: "lockView",
    label: "Lock Field View",
    type: "system",
    shortcutKey: "toggle-lock-view",
    iconComponent: LockIcon,
  },
  {
    id: "newPath",
    label: "New Path",
    type: "system",
    shortcutKey: "new-file",
    iconComponent: PlusIcon,
  },
  {
    id: "settings",
    label: "Settings Menu",
    type: "system",
    shortcutKey: "open-settings",
    iconComponent: WrenchIcon,
  },
  {
    id: "feedback",
    label: "Feedback",
    type: "system",
    iconComponent: FeedbackIcon,
  },
  {
    id: "discord",
    label: "Discord Server",
    type: "system",
    iconComponent: DiscordIcon,
  },
  {
    id: "github",
    label: "GitHub Repo",
    type: "system",
    iconComponent: GithubIcon,
  },

  // Structural items
  { id: "separator", label: "Separator", type: "separator" },
  { id: "spacer", label: "Spacer (Flexible Space)", type: "spacer" },

  // Setting Toggles (Rendered generically)
  {
    id: "showRobotArrows",
    label: "Show Robot Arrows",
    type: "setting",
    settingKey: "showRobotArrows",
    iconComponent: RobotPlaceholderIcon,
  },
  {
    id: "showFakeHeadingArrow",
    label: "Show Fake Heading Arrow",
    type: "setting",
    settingKey: "showFakeHeadingArrow",
    iconComponent: ShowFakeHeadingArrowIcon,
  },
  {
    id: "validateFieldBoundaries",
    label: "Validate Field Boundaries",
    type: "setting",
    settingKey: "validateFieldBoundaries",
    iconComponent: ValidateFieldBoundariesIcon,
  },
  {
    id: "continuousValidation",
    label: "Continuous Validation",
    type: "setting",
    settingKey: "continuousValidation",
    iconComponent: ContinuousValidationIcon,
  },
  {
    id: "restrictDraggingToField",
    label: "Restrict Dragging To Field",
    type: "setting",
    settingKey: "restrictDraggingToField",
    iconComponent: RestrictDraggingToFieldIcon,
  },
  {
    id: "smartSnapping",
    label: "Smart Snapping",
    type: "setting",
    settingKey: "smartSnapping",
    iconComponent: SmartSnappingIcon,
  },
  {
    id: "showDebugSequence",
    label: "Show Debug Sequence",
    type: "setting",
    settingKey: "showDebugSequence",
    iconComponent: ClipboardIcon,
  },
  {
    id: "autoExportCode",
    label: "Auto Export Code",
    type: "setting",
    settingKey: "autoExportCode",
    iconComponent: DownloadIcon,
  },
  {
    id: "followRobot",
    label: "Follow Robot",
    type: "setting",
    settingKey: "followRobot",
    iconComponent: FollowRobotIcon,
  },
  {
    id: "showTelemetryTab",
    label: "Show Live Telemetry Tab",
    type: "setting",
    settingKey: "showTelemetryTab",
    iconComponent: ShowTelemetryTabIcon,
  },
  {
    id: "showRobot",
    label: "Toggle Robot Visibility",
    type: "system",
    shortcutKey: "toggle-robot-visibility",
    iconComponent: ShowRobotIcon,
  },
  {
    id: "presentationMode",
    label: "Presentation Mode",
    type: "system",
    iconComponent: PresentationModeIcon,
  },
  {
    id: "whatsNew",
    label: "What's New & Docs",
    type: "system",
    iconComponent: StarIcon,
  },
  {
    id: "onboarding",
    label: "Restart Tutorial",
    type: "system",
    iconComponent: QuestionMarkIcon,
  },
  {
    id: "exportImage",
    label: "Export as Image",
    type: "system",
    iconComponent: PhotoIcon,
  },
  {
    id: "exportGif",
    label: "Export as GIF",
    type: "system",
    iconComponent: ExportGifIcon,
  },
];

/** Icons users can choose for their own sidebar buttons, by name. */
export const CUSTOM_ICON_CHOICES: Record<string, Component<any>> = {
  ...ICONS,
  Arrow: ICONS.ArrowRightIcon,
  Plus: ICONS.PlusIcon,
  Save: ICONS.SaveIcon,
  Trash: ICONS.TrashIcon,
  Folder: ICONS.FolderIcon,
  Wrench: ICONS.WrenchIcon,
};

/** Every icon name a saved custom button may use, including older short names. */
export const CUSTOM_ICON_MAP: Record<string, Component<any>> = {
  ...CUSTOM_ICON_CHOICES,
  List: ICONS.ListIcon,
  Play: ICONS.PlayIcon,
  Code: ICONS.CodeIcon,
  Terminal: ICONS.TerminalIcon,
  Star: ICONS.StarIcon,
  Bolt: ICONS.ZapIcon,
  Eye: ICONS.EyeIcon,
  Zap: ICONS.ZapIcon,
  Box: ICONS.BoxIcon,
  Compass: ICONS.PieSliceIcon,
  // Removed by the MattsIcons redraw.
  ArrowDownTrayIcon: ICONS.UploadIcon,
  ExitPresentationModeIcon: ICONS.LogOutIcon,
  ChevronRightSolidIcon: ICONS.PlayIcon,
  VelocityHeatmapIcon: ICONS.ActivityIcon,
  ResetIcon: ICONS.RotateCcwIcon,
  CloudArrowDownIcon: ICONS.CloudArrowUpIcon,
  ArrowsPointingOutIcon: ICONS.AdjustmentsIcon,
  CompassIcon: ICONS.PieSliceIcon,
  ViewGridIcon: ICONS.Bars3Icon,
  SidebarHiddenIcon: ICONS.SquareIcon,
  FieldTabIcon: ICONS.MailIcon,
};
