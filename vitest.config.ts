import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * Unit tests only, in Node.
 *
 * There is deliberately no jsdom and no component rendering. Whether a page
 * works is a question for a browser, and `npm run e2e` asks three of them.
 * `check:contrast` measures every token pair in every theme, and
 * `eslint-plugin-jsx-a11y` runs strict.
 *
 * What is tested here is the logic those tools can't see: color math, a
 * hand-written frontmatter parser, when the map lowers its quality, the
 * content's own integrity, and the class merging every component's overrides
 * depend on.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["{lib,scripts,src,eslint-rules,components}/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});
