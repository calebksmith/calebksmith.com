#!/usr/bin/env node
/**
 * Verifies every surface/foreground token pair, in every theme and mode.
 *
 * Reads the values out of app/globals.css rather than holding its own copy —
 * otherwise this becomes a second source of truth that can silently disagree
 * with the stylesheet it claims to check.
 *
 * Run: npm run check:contrast
 *
 * AA: 4.5:1 body text, 3:1 large text and non-text. AAA: 7:1.
 * The high-contrast theme is held to AAA on every text pair.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { GLASS_PAIRS, PAIRS } from "./contrast-pairs.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(root, "app/globals.css"), "utf8");

/**
 * Only the screen token layer is checked.
 *
 * The `@media print` block redefines the same `:root[...]` selectors to force a
 * light palette on paper. Without this cut, a selector lookup could match the
 * print declarations instead of the real ones and report contrast for a palette
 * nobody sees on screen — silently, and always passing, since print is black on
 * white. Print output is not gated here; it is black on white by construction.
 */
const printIndex = source.indexOf("@media print");
// Prettier wraps a long selector inside its parentheses; the selectors below
// are written on one line, so the wrapping is undone before looking them up.
const css = (printIndex === -1 ? source : source.slice(0, printIndex))
  .replace(/\(\s+/g, "(")
  .replace(/\s+\)/g, ")");

/* --- WCAG math ------------------------------------------------------------ */

const channel = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex) => {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** A see-through color over a solid one, as the solid color the eye gets. */
const over = (glass, behind) => {
  const at = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const alpha = at(glass, 3) / 255;
  return `#${[0, 1, 2]
    .map((i) => at(glass, i) * alpha + at(behind, i) * (1 - alpha))
    .map((v) => Math.round(v).toString(16).padStart(2, "0"))
    .join("")}`;
};

/* --- Extract token blocks from the stylesheet ----------------------------- */

/** Returns the `--ck-*: #hex;` declarations of the block opened by `selector`. */
function block(selector) {
  const start = css.indexOf(selector);
  if (start === -1)
    throw new Error(`Selector not found in globals.css: ${selector}`);
  const open = css.indexOf("{", start);
  const end = css.indexOf("}", open);
  const body = css.slice(open + 1, end);

  const tokens = {};
  for (const [, name, value] of body.matchAll(
    /--ck-([a-z-]+)\s*:\s*(#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?)\s*;/g,
  )) {
    tokens[name] = value;
  }
  return tokens;
}

// Each theme/mode pair maps to the selector that defines it. The dark variants
// are declared twice in the stylesheet (media query + explicit [data-mode]);
// checking the explicit one is sufficient because they must be identical —
// and the check below proves they are.
const base = {
  light: block(":root {"),
  dark: block(':root[data-mode="dark"] {'),
};

// The case study palette sets only its accent pairs; every other value is the
// default theme's, so it is measured on top of the mode it sits in.
const palette = (mode, selector) => ({ ...base[mode], ...block(selector) });

const themes = {
  "default · light": base.light,
  "default · dark": base.dark,
  "contrast · light": block(':root[data-theme="contrast"] {'),
  "contrast · dark": block(':root[data-theme="contrast"][data-mode="dark"] {'),
  "blue · light": palette(
    "light",
    ':root:not([data-theme]):not([data-mode="dark"]):has([data-surface="blue"])',
  ),
  "blue · dark": palette(
    "dark",
    ':root:not([data-theme])[data-mode="dark"]:has([data-surface="blue"])',
  ),
};

// The colors of people, of tools, of the product's screens and of the night sky
// are declared once and hold in every theme that doesn't set its own, so each
// theme is measured with them, to the standard that theme is held to.
const shared = Object.entries(base.light).filter(([name]) =>
  /^(person|tool|screen|device|sky-night)/.test(name),
);
for (const tokens of Object.values(themes)) {
  for (const [name, value] of shared) tokens[name] ??= value;
}

/* --- What gets checked ---------------------------------------------------- */

const NON_TEXT = new Set(["input", "ring", "screen-input"]);
const DECORATIVE = new Set(["border"]);

/* --- Run ------------------------------------------------------------------ */

let failures = 0;

// The two declarations of each dark theme must agree, or the toggle and the
// system preference would render differently.
for (const [name, selectors] of [
  [
    "default · dark",
    [':root:not([data-mode="light"]) {', ':root[data-mode="dark"] {'],
  ],
  [
    "contrast · dark",
    [
      ':root[data-theme="contrast"]:not([data-mode="light"]) {',
      ':root[data-theme="contrast"][data-mode="dark"] {',
    ],
  ],
  [
    "blue · dark",
    [
      ':root:not([data-theme]):not([data-mode="light"]):has([data-surface="blue"])',
      ':root:not([data-theme])[data-mode="dark"]:has([data-surface="blue"])',
    ],
  ],
]) {
  const [a, b] = selectors.map(block);
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[key] !== b[key]) {
      console.error(
        `MISMATCH ${name}: --ck-${key} is ${a[key]} in the media query but ${b[key]} under [data-mode="dark"]`,
      );
      failures++;
    }
  }
}

for (const [name, tokens] of Object.entries(themes)) {
  const isHighContrast = name.startsWith("contrast");
  console.log(`\n${name}`);

  const measured = [
    ...PAIRS.map(([surface, fg]) => [surface, fg, tokens[surface]]),
    ...GLASS_PAIRS.flatMap(([surface, fg]) =>
      ["#000000", "#ffffff"].map((behind) => [
        `${surface} on ${behind === "#000000" ? "black" : "white"}`,
        fg,
        over(tokens[surface], behind),
      ]),
    ),
  ];
  for (const [surface, fg, ground] of measured) {
    const r = ratio(ground, tokens[fg]);
    const label = `${surface}/${fg}`.padEnd(36);
    const value = r.toFixed(2).padStart(6);

    if (DECORATIVE.has(fg)) {
      console.log(`  ${label} ${value}   —     decorative`);
      continue;
    }

    const floor = NON_TEXT.has(fg) ? 3 : 4.5;
    const required = isHighContrast && !NON_TEXT.has(fg) ? 7 : floor;
    const pass = r >= required;
    if (!pass) failures++;

    const verdict = !pass
      ? `FAIL (needs ${required}:1)`
      : r >= 7
        ? "AAA"
        : "AA";
    console.log(
      `  ${label} ${value}   ${NON_TEXT.has(fg) ? "3:1 " : "AA  "}  ${verdict}`,
    );
  }
}

if (failures > 0) {
  console.error(`\n${failures} failure(s).`);
  process.exit(1);
}
console.log("\nAll pairs pass.");
