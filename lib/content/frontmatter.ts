/**
 * Case study frontmatter: the type, the parser, and the validation.
 *
 * Split from `work.ts` so it can be tested. Everything here is pure: it takes
 * a string and returns data or throws, while `work.ts` keeps the parts that
 * touch the filesystem and are therefore server-only.
 */

export type CaseStudy = {
  slug: string;
  /** `Name: What it is`: the feature first, then a plain description. */
  title: string;
  /** The part before the colon: the header, the map, links between studies. */
  name: string;
  /** The part after it: the first slide's headline. */
  descriptor: string;
  /** The four facts on the first slide. */
  role: string;
  /** What part of the platform it reached: "Mobile, web portal, Windows". */
  platform: string;
  /** "2023–2026". */
  timeline: string;
  /** The one result that sums it up: "+65% Daily 5 completions". */
  outcome: string;
  /** For search results and link previews. */
  summary: string;
  /** Its place in the list of case studies. */
  order: number;
  /**
   * Shown in development and left out of production builds, so a study can
   * be reviewed locally before it's ready to publish.
   */
  draft: boolean;
  /** The slides, in MDX, compiled by components/deck/study-deck.tsx. */
  body: string;
};

/**
 * Minimal frontmatter parser: `key: value`, one to a line, with optional
 * quotes. A YAML dependency would buy support for anchors, block scalars, and
 * nested maps, none of which belong in a case study header.
 */
export function parseFrontmatter(source: string, file: string) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!match) {
    throw new Error(`${file}: missing frontmatter block`);
  }

  const [, head, body] = match;
  const data: Record<string, string> = {};

  for (const line of head.split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;

    const separator = line.indexOf(":");
    if (separator === -1) {
      throw new Error(`${file}: cannot parse frontmatter line: ${line}`);
    }
    data[line.slice(0, separator).trim()] = line
      .slice(separator + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }

  return { data, body: body.trim() };
}

export function required(
  data: Record<string, string>,
  key: string,
  file: string,
): string {
  const value = data[key];
  if (!value) {
    throw new Error(`${file}: frontmatter is missing "${key}"`);
  }
  return value;
}

/**
 * Turn one parsed file into a case study, or throw saying which file and why.
 * Every failure names the file, so nobody has to find it by bisecting.
 */
export function toCaseStudy(
  file: string,
  data: Record<string, string>,
  body: string,
): CaseStudy {
  // Fail closed. A value that isn't plainly true or false (`yes`, `True`, a
  // typo) stops the build rather than quietly publishing a draft.
  const { draft = "false" } = data;
  if (draft !== "true" && draft !== "false") {
    throw new Error(`${file}: draft must be true or false — got "${draft}"`);
  }

  const order = Number(required(data, "order", file));
  if (!Number.isInteger(order)) {
    throw new Error(
      `${file}: order must be a whole number — got "${data.order}"`,
    );
  }

  // Titles inform rather than tease: a reader should know what the feature is
  // before clicking. The second part stands alone as the first slide's
  // headline, so it starts with a capital like any headline.
  const title = required(data, "title", file);
  const separator = title.indexOf(": ");
  if (separator < 1 || separator === title.length - 2) {
    throw new Error(
      `${file}: title must name the feature first, as "Name: What it is" — got "${title}"`,
    );
  }
  const descriptor = title.slice(separator + 2);
  if (/^\p{Ll}/u.test(descriptor)) {
    throw new Error(
      `${file}: "${descriptor}" is the first slide's headline, so it starts with a capital`,
    );
  }

  return {
    slug: file.replace(/\.mdx$/, ""),
    title,
    name: title.slice(0, separator),
    descriptor,
    role: required(data, "role", file),
    platform: required(data, "platform", file),
    timeline: required(data, "timeline", file),
    outcome: required(data, "outcome", file),
    summary: required(data, "summary", file),
    order,
    draft: draft === "true",
    body,
  };
}
