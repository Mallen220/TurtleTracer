// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
export interface ConfirmOptions {
  title?: string;
  confirmLabel?: string;
  /** For actions that lose something. */
  danger?: boolean;
}

type Ask = (message: string, options: ConfirmOptions) => Promise<boolean>;

// Without the in-app dialog (tests, or before it mounts) the system one asks.
const systemConfirm: Ask = async (message) => globalThis.confirm(message);
let dialog = systemConfirm;

/** ConfirmDialog registers itself here. */
export function setConfirmDialog(ask: Ask = systemConfirm) {
  dialog = ask;
}

/** Asks the user to agree to something. Resolves false if they cancel. */
export const askConfirm = (message: string, options: ConfirmOptions = {}) =>
  dialog(message, options);
