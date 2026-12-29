#!/usr/bin/env node
/**
 * Is the public snapshot worth refreshing?
 *
 * This repository is private. What the public sees is
 * calebksmith/calebksmith.com, a copy of `main` that is refreshed by hand. A
 * copy refreshed by hand drifts, and drift nobody can see is drift nobody
 * fixes. So after every merge this compares `main` with the snapshot and makes
 * the case both ways: why the public copy should catch up now, and why it can
 * wait. When there is no case for a refresh, it just says no.
 *
 * Not every change earns a refresh. A copy edit is visible on the site the
 * moment it deploys; the code behind it has not changed in any way a reader of
 * the repository would care about. A new page, a new component, a new rule or
 * a change to the guardrails is the work sample itself, and the public copy
 * should show it.
 *
 * Run: npm run check:snapshot
 */

import { execFileSync } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const SNAPSHOT_REPO = "https://github.com/calebksmith/calebksmith.com";

/** Words on the site, per locale. They ship with every deploy and change no code. */
const COPY = [
  /^lib\/i18n\/messages\/[a-z]{2}\.ts$/,
  /^lib\/content\/resume\/[a-z]{2}\.ts$/,
  /^src\/content\//,
];

/** Upkeep a reader of the code would not miss. */
const UPKEEP = [
  "package.json",
  "package-lock.json",
  ".github/",
  ".prettierrc.json",
  ".prettierignore",
  "lighthouserc.json",
  "playwright.config.ts",
  "e2e/",
];

/** What a reader of the repository opens first. */
const FRONT_DOOR = ["README.md", "CLAUDE.md", "AGENTS.md"];

/** The guardrails: the rules and the checks that hold them. */
const RULES = [
  "eslint-rules/",
  "scripts/check-",
  "scripts/contrast-pairs.mjs",
  ".claude/skills/",
  "docs/",
];

/** Under this many changed lines of code, with nothing new, a refresh can wait. */
export const SMALL_CHANGE = 40;

const matches = (path, prefixes) =>
  prefixes.some((p) =>
    p.endsWith("/") || p.endsWith("-") ? path.startsWith(p) : path === p,
  );

/** Sorts one changed path into copy, upkeep, or code. */
export function kindOf(path) {
  if (matches(path, UPKEEP)) return "upkeep";
  if (/\.test\.ts$/.test(path)) return "upkeep";
  if (COPY.some((re) => re.test(path))) return "copy";
  return "code";
}

const isPage = (path) =>
  /^app\/.*\/page\.tsx$/.test(path) ||
  /^src\/content\/(work|pages)\/[^/]+\/[^/]+\.mdx$/.test(path);

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const list = (changes) =>
  changes
    .slice(0, 3)
    .map((c) => `\`${c.path}\``)
    .join(", ") +
  (changes.length > 3 ? `, and ${changes.length - 3} more` : "");

/**
 * The case for refreshing the snapshot now, and the case for waiting.
 *
 * `changes` is `{ status, path, added, removed }` per file changed since the
 * snapshot. Added and removed are line counts; binary files count as zero.
 */
export function makeCase(changes) {
  const code = changes.filter((c) => kindOf(c.path) === "code");
  const copy = changes.filter((c) => kindOf(c.path) === "copy");
  const upkeep = changes.filter((c) => kindOf(c.path) === "upkeep");

  const pages = changes.filter((c) => isPage(c.path) && c.status !== "M");
  const components = code.filter(
    (c) => c.path.startsWith("components/") && c.status === "A",
  );
  const frontDoor = code.filter((c) => matches(c.path, FRONT_DOOR));
  const rules = code.filter((c) => matches(c.path, RULES));
  const other = code.filter(
    (c) =>
      !components.includes(c) &&
      !frontDoor.includes(c) &&
      !rules.includes(c) &&
      !pages.includes(c),
  );
  const lines = code.reduce((n, c) => n + c.added + c.removed, 0);

  const caseFor = [];
  if (pages.length) {
    caseFor.push(
      `Pages were added or removed (${list(pages)}). The public code doesn't have them.`,
    );
  }
  if (components.length) {
    caseFor.push(`New components: ${list(components)}.`);
  }
  if (frontDoor.length) {
    caseFor.push(
      `${list(frontDoor)} changed. A reader who follows the code link from the site sees the older description first.`,
    );
  }
  if (rules.length) {
    caseFor.push(
      `The guardrails changed (${list(rules)}). They are the part of the code the site points people to.`,
    );
  }
  if (other.length) {
    caseFor.push(
      `Code changed in ${plural(other.length, "file")}: ${list(other)}.`,
    );
  }

  const caseAgainst = [];
  if (caseFor.length) {
    if (lines < SMALL_CHANGE && !pages.length && !components.length) {
      caseAgainst.push(
        `The code change is small: ${plural(lines, "line")} across ${plural(code.length, "file")}, with no new pages or components.`,
      );
    }
    if (copy.length) {
      caseAgainst.push(
        `${plural(copy.length, "copy file")} changed too, but copy is already live on the site and needs no refresh on its own.`,
      );
    }
  }

  return { caseFor, caseAgainst, code, copy, upkeep };
}

/** Why there is nothing to refresh, in one line. */
function why({ copy, upkeep }) {
  if (!copy.length && !upkeep.length) return "The snapshot matches main.";
  const parts = [];
  if (copy.length)
    parts.push(`${plural(copy.length, "copy file")}, already live on the site`);
  if (upkeep.length)
    parts.push(`${plural(upkeep.length, "dependency, CI or test file")}`);
  return `Only ${parts.join(" and ")} changed since the snapshot.`;
}

/** The report, as Markdown for the job summary and the PR comment. */
export function report(result, snapshotDate) {
  const { caseFor, caseAgainst, code, copy, upkeep } = result;
  const since = snapshotDate ? ` (snapshot from ${snapshotDate})` : "";

  if (!caseFor.length) {
    return `**No snapshot refresh is needed with this merge.** ${why(result)}`;
  }

  const lines = [
    `**Public snapshot refresh: worth considering**${since}`,
    "",
    "**Case for refreshing**",
    ...caseFor.map((r) => `- ${r}`),
    "",
    "**Case for waiting**",
    ...(caseAgainst.length ? caseAgainst.map((r) => `- ${r}`) : ["- None."]),
    "",
    "<details><summary>Files changed since the snapshot</summary>",
    "",
  ];
  for (const [label, group] of [
    ["Code", code],
    ["Copy", copy],
    ["Upkeep", upkeep],
  ]) {
    if (!group.length) continue;
    lines.push(`${label}:`, "");
    for (const c of group) lines.push(`- \`${c.path}\``);
    lines.push("");
  }
  lines.push(
    "</details>",
    "",
    'To publish, ask Claude in the Portfolio project to "refresh the public snapshot".',
  );
  return lines.join("\n");
}

/**
 * Joins `git diff --name-status` and `--numstat` into one list. Run both with
 * `--no-renames`, so a moved page reads as one page removed and one added.
 */
export function parseDiff(nameStatus, numstat) {
  const counts = new Map();
  for (const line of numstat.split("\n").filter(Boolean)) {
    const [added, removed, path] = line.split("\t");
    counts.set(path, {
      added: Number(added) || 0,
      removed: Number(removed) || 0,
    });
  }
  const withCounts = (status, path) => ({
    status,
    path,
    ...(counts.get(path) ?? { added: 0, removed: 0 }),
  });
  return nameStatus
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [status, path] = line.split("\t");
      return withCounts(status[0], path);
    });
}

function main() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  git("fetch", "--quiet", "--depth=1", SNAPSHOT_REPO, "main");
  const snapshotDate = git("log", "-1", "--format=%cs", "FETCH_HEAD").trim();
  const changes = parseDiff(
    git("diff", "--name-status", "--no-renames", "FETCH_HEAD", "HEAD"),
    git("diff", "--numstat", "--no-renames", "FETCH_HEAD", "HEAD"),
  );
  const result = makeCase(changes);
  const markdown = report(result, snapshotDate);

  console.log(markdown);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
  }
  if (process.env.GITHUB_ACTIONS) {
    writeFileSync("snapshot-report.md", markdown);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
