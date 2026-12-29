import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Reduced motion is declared twice in globals.css: under the media query, for
 * the device setting, and scoped to :root[data-motion="reduce"], for the
 * site's own switch. Same idea as the two dark declarations: if they drift,
 * the switch and the device setting would give different pages.
 */
const css = readFileSync(join(__dirname, "..", "app", "globals.css"), "utf8");

function mediaBlock(): string {
  const start = css.indexOf("@media (prefers-reduced-motion: reduce) {");
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i);
  }
  throw new Error("Unclosed reduced-motion block");
}

function switchBlock(): string {
  const marker = css.indexOf('The site\'s own "Reduce motion" switch');
  const start = css.indexOf("*/", marker) + 2;
  // The copy runs until the next top-level section comment.
  const end = css.indexOf("/* ====", start);
  return css.slice(start, end === -1 ? undefined : end);
}

const normalize = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/:root\[data-motion="reduce"\]\s?/g, "")
    .replace(/\s+/g, " ")
    .trim();

describe("reduced motion", () => {
  it("the switch's rules match the media query's", () => {
    expect(normalize(switchBlock())).toBe(normalize(mediaBlock()));
  });
});
