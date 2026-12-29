import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The map and the case studies are illustrations with a lot of moving parts,
 * so they're styled in CSS modules rather than class strings. The lint rules
 * that keep raw values out of markup can't see those files. This is the same
 * rule for them: colors, text sizes, and easing come from the tokens.
 */
const ROOT = join(__dirname, "..", "components");

const modules = readdirSync(ROOT, { recursive: true })
  .map(String)
  .filter((file) => file.endsWith(".module.css"))
  .map((file) => [file, readFileSync(join(ROOT, file), "utf8")] as const);

const globals = readFileSync(
  join(__dirname, "..", "app", "globals.css"),
  "utf8",
);

/** Declarations with comments stripped, as `property: value`. */
const declarations = (css: string) =>
  [
    ...css
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .matchAll(/([a-z-]+):\s*([^;{}]+);/g),
  ].map(([, property, value]) => ({ property, value }));

/** Strips `var(…)` and `url(…)`, so a name like `--ck-black` isn't a color. */
const literal = (value: string) => value.replace(/(var|url)\([^)]*\)/g, "");

describe("CSS modules", () => {
  it("finds some", () => {
    expect(modules.length).toBeGreaterThan(0);
  });

  it.each(modules)("%s takes its colors from tokens", (_file, css) => {
    const raw = declarations(css).filter(({ value }) =>
      /#[0-9a-f]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab)\(|\b(white|black)\b/i.test(
        literal(value),
      ),
    );
    expect(raw).toEqual([]);
  });

  it.each(modules)("%s sizes text relative to something", (_file, css) => {
    const raw = declarations(css).filter(
      ({ property, value }) => property === "font-size" && /\dpx/.test(value),
    );
    expect(raw).toEqual([]);
  });

  it.each(modules)("%s eases on the site's two curves", (_file, css) => {
    const raw = declarations(css).filter(
      ({ property, value }) =>
        /^(animation|transition)(-timing-function)?$/.test(property) &&
        /cubic-bezier|\b(linear|ease|ease-in|ease-out|ease-in-out)\b/.test(
          literal(value),
        ),
    );
    expect(raw).toEqual([]);
  });

  it.each(modules)("%s only reads tokens that exist", (_file, css) => {
    const missing = [...css.matchAll(/var\((--ck-[a-z0-9-]+)/g)]
      .map((match) => match[1])
      .filter((name) => !globals.includes(`${name}:`));
    expect(missing).toEqual([]);
  });
});
