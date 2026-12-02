// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
/// <reference types="svelte" />
/// <reference types="vite/client" />

import type { ElectronAPI } from "./types";

interface ImportMetaEnv {}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "prettier-plugin-java";

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
  var electronAPI: ElectronAPI | undefined;
}
