// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
// How faceted the icons are: 0 soft corners, 1 six-sided. Each app sets it once in its root file.
// shortcut: not reactive, so set it before icons render; make it $state when it becomes a user setting.
export let iconShape = 0;
/** @param {number} t */
export function setIconShape(t) {
  iconShape = t;
}

const D = / d="([^"]*)"/g,
  NUMBER = /-?[\d.]+/g;

/** @param {string} soft @param {string} hard @param {number} t */
// soft and hard are the same SVG with the same commands, so only the numbers in between change
export function blend(soft, hard, t) {
  if (!(t > 0) || soft === hard) return soft;
  const to = [...hard.matchAll(D)].map((m) => m[1].match(NUMBER) ?? []);
  let shape = 0;
  return soft.replace(D, (_, /** @type {string} */ d) => {
    const end = to[shape++];
    let i = 0;
    return ` d="${d.replace(NUMBER, (n) => String(+(+n + (+end[i++] - +n) * Math.min(t, 1)).toFixed(3)))}"`;
  });
}

// the closed outlines, which are what the two-tone tint fills
export const closed = (/** @type {string} */ body) =>
  [...body.matchAll(D)].flatMap((m) => m[1].match(/M[^MZ]*Z/g) ?? []).join("");
