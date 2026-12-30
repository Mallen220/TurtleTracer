// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
// The icon art is built into the app from the MattsIcons release named in package.json.
// To move to another release, change the number after `MattsIcons#v` there and run `npm install`.
import release from "mattsicons/release/icons.json";

export const art = release.icons as Record<string, Record<string, unknown>>;

/** Which icon the component being created should show. */
export const next: { name: string; defaults: Record<string, unknown> } = {
  name: "",
  defaults: {},
};
