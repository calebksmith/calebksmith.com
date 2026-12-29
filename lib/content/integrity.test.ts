import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { GATED_PATH } from "@/lib/access";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";

import { parseFrontmatter, toCaseStudy, type CaseStudy } from "./frontmatter";

/**
 * The content itself, checked.
 *
 * These are not unit tests — they read the real `src/content/work/<locale>/*.mdx`
 * and the real dictionaries. That is the point. The failure this catches is drift: a case
 * study gets renamed or its slug changes, and a link somewhere else keeps
 * pointing at the old one. Nothing else in the pipeline notices, because a
 * `<Link href>` to a dead route is valid TypeScript, passes lint, and builds.
 * It 404s for a reader.
 *
 * It is a live risk here: the map's feature cards open a study at one of its
 * slides, by id, and the résumé data references slugs by hand. With more than
 * one locale, each of those exists once per language.
 */

const WORK_DIR = join(process.cwd(), "src/content/work");

/** Every case study, per enabled locale, parsed exactly as the site parses it. */
const byLocale = Object.fromEntries(
  LOCALES.map((locale) => {
    const dir = join(WORK_DIR, locale);
    const files = readdirSync(dir).filter((f) => f.endsWith(".mdx"));
    return [
      locale,
      files.map((file) => {
        const { data, body } = parseFrontmatter(
          readFileSync(join(dir, file), "utf8"),
          `${locale}/${file}`,
        );
        return toCaseStudy(file, data, body);
      }),
    ];
  }),
) as Record<Locale, CaseStudy[]>;

const files = readdirSync(join(WORK_DIR, DEFAULT_LOCALE)).filter((f) =>
  f.endsWith(".mdx"),
);
const studies = byLocale[DEFAULT_LOCALE];
const slugs = new Set(studies.map((s) => s.slug));

/**
 * What production builds. A draft is left out of every production build, so a
 * published page that links to one 404s for a reader even though the file
 * exists. Drafts themselves may link anywhere; they're only seen locally.
 */
const published = new Set(studies.filter((s) => !s.draft).map((s) => s.slug));
const reachableFrom = (study: { draft: boolean }) =>
  study.draft ? slugs : published;

/** The ids of a study's slides, in order. Each is an address: `/work/x#id`. */
function slidesOf(study: CaseStudy): string[] {
  return [...study.body.matchAll(/<Slide\s[^>]*?\bid="([^"]+)"/g)].map(
    (match) => match[1],
  );
}

/** Every `/work/<slug>` reference in a file, wherever it appears. */
function workLinks(source: string): string[] {
  return [...source.matchAll(/\/work\/([a-z0-9-]+)/g)].map((m) => m[1]);
}

/** Every file in a directory, recursively — dictionaries and résumé data. */
function sourcesIn(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir), { recursive: true })
    .map(String)
    .filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith(".test.ts"))
    .map((f) => join(dir, f));
}

describe("case study files", () => {
  it("finds some", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)("%s parses and validates", (file) => {
    const { data, body } = parseFrontmatter(
      readFileSync(join(WORK_DIR, DEFAULT_LOCALE, file), "utf8"),
      file,
    );
    expect(() => toCaseStudy(file, data, body)).not.toThrow();
  });

  it("has a unique slug per study", () => {
    expect(slugs.size).toBe(studies.length);
  });

  it.each(
    LOCALES.flatMap((l) => byLocale[l].map((s) => [l, s.slug, s] as const)),
  )(
    "%s/%s has a summary short enough for a search result",
    (_locale, _slug, study) => {
      expect(study.summary.length).toBeGreaterThan(20);
      // Long enough to say something, short enough not to be cut far short.
      expect(study.summary.length).toBeLessThan(240);
    },
  );

  it.each(studies.map((s) => [s.slug, s] as const))(
    "%s tells its story in slides: an overview, a problem, and where it ended",
    (_slug, study) => {
      const slides = slidesOf(study);
      expect(slides.length).toBeGreaterThan(3);
      expect(new Set(slides).size).toBe(slides.length);
      expect(slides).toEqual(
        expect.arrayContaining(["overview", "problem", "impact"]),
      );
      expect(slides[0]).toBe("overview");
    },
  );
});

describe("every locale has every case study", () => {
  // A translation is the same study in another language: same slug, same
  // place in the order, same slides. Titles and prose are the only things
  // allowed to differ, so a missing file or a renamed slide fails here rather
  // than as a 404 or a link that opens the wrong part of the story.
  const others: Locale[] = LOCALES.filter((l) => l !== DEFAULT_LOCALE);

  if (others.length === 0) {
    it("has only the default locale enabled, so there is nothing to compare", () => {
      expect(LOCALES).toEqual([DEFAULT_LOCALE]);
    });
    return;
  }

  it.each(others)("%s matches the default locale", (locale) => {
    const translated = byLocale[locale];
    expect(translated.map((s) => s.slug).sort()).toEqual([...slugs].sort());

    for (const study of studies) {
      const other = translated.find((s) => s.slug === study.slug)!;
      expect(other.order, `${locale}/${study.slug} order`).toBe(study.order);
      expect(slidesOf(other), `${locale}/${study.slug} slides`).toEqual(
        slidesOf(study),
      );
    }
  });
});

describe("internal links resolve", () => {
  it.each(studies.map((s) => [s.slug, s] as const))(
    "%s links only to case studies that exist",
    (slug, study) => {
      for (const target of workLinks(study.body)) {
        expect(
          reachableFrom(study).has(target),
          `${slug}.mdx links to /work/${target}, which ${slugs.has(target) ? "is a draft" : "does not exist"}`,
        ).toBe(true);
      }
    },
  );

  it.each(studies.map((s) => [s.slug, s] as const))(
    "%s does not link to itself",
    (slug, study) => {
      expect(workLinks(study.body)).not.toContain(slug);
    },
  );

  it("every /work/ link in the copy points at a real case study", () => {
    // The class of bug this exists for: the résumé links case studies by slug,
    // and nothing else would notice if one were renamed.
    const sources = [
      ...sourcesIn("lib/i18n/messages"),
      ...sourcesIn("lib/content/resume"),
    ];
    expect(sources.length).toBeGreaterThan(0);

    for (const path of sources) {
      const source = readFileSync(join(process.cwd(), path), "utf8");
      for (const target of workLinks(source)) {
        expect(
          published.has(target),
          `${path} links to /work/${target}, which ${slugs.has(target) ? "is a draft" : "does not exist"}`,
        ).toBe(true);
      }
    }
  });

  it.each(LOCALES)(
    "every stop on the %s map's feature cards is a slide of its study",
    (locale) => {
      const cards = Object.entries(messages[locale].map.features.cards);
      expect(cards.length).toBeGreaterThan(0);

      for (const [slug, { stops }] of cards) {
        const study = byLocale[locale].find((s) => s.slug === slug);
        expect(study, `a card opens /work/${slug}`).toBeDefined();
        for (const { slide } of stops) {
          expect(slidesOf(study!), `${slug} has no slide "${slide}"`).toContain(
            slide,
          );
        }
      }
    },
  );
});

/**
 * Screens from inside Vimocity's app never go in `public/`: they are gated,
 * served from the private Blob store to people with an access link. Only
 * screens anyone can open without an account are public files, and they are
 * named here — so adding one is a decision someone makes on purpose, and a
 * logged-in screenshot can't drift back in with the next batch of images.
 */
const PUBLIC_MEDIA: Record<string, readonly string[]> = {
  // Each study's first picture. Content sharing's is an Unsplash photo of
  // workers in hard hats. The other two are drawings on sample data, of the
  // Daily 5 and of VimUI components (see docs/decisions/0010).
  "content-sharing": ["overview"],
  "design-system": ["overview"],
  // The office is an Unsplash photo. The reminder is a recreation on sample
  // data, around an Unsplash photo.
  "daily-movement": ["office", "overview", "reminder-phones"],
  // The homepage map, drawn by `npm run capture:map`.
  map: ["map", "map-before"],
  // The moves in the Daily 5 video: Unsplash photos.
  moves: ["arms", "lunge", "reach", "side"],
  // The faces on person tags: Unsplash portraits, cut out onto a flat color.
  people: ["admin", "desk", "field", "lead", "safety"],
  // The slides a feature card flips through, captured from this site.
  stops: Object.entries(messages[DEFAULT_LOCALE].map.features.cards).flatMap(
    ([slug, { stops }]) =>
      stops.flatMap(({ slide }) => [
        `${slug}-${slide}`,
        `${slug}-${slide}-dark`,
      ]),
  ),
  // Stills in the sample video library: Unsplash photos.
  videos: [
    "brief",
    "field",
    "heat",
    "lift",
    "shoulder",
    "stretch",
    "sun",
    "trench",
    "water",
  ],
};

describe("screenshots", () => {
  it("public/media holds only screens that are public anyway", () => {
    const present = readdirSync(join(process.cwd(), "public/media"), {
      recursive: true,
    })
      .map((file) => String(file).split("\\").join("/"))
      .filter((file) => file.endsWith(".webp"));
    const allowed = Object.entries(PUBLIC_MEDIA).flatMap(([dir, names]) =>
      names.map((name) => `${dir}/${name}.webp`),
    );
    expect(present.sort()).toEqual(allowed.sort());
  });

  it("every real screen names a path in the private store", () => {
    // A slide's real screen, in `screen={{ src: "…" }}`.
    const srcs = LOCALES.flatMap((locale) =>
      byLocale[locale].flatMap((study) =>
        [...study.body.matchAll(/\bscreen=\{\{[\s\S]*?\}\}/g)].flatMap(
          (screen) =>
            [...screen[0].matchAll(/\bsrc:\s*"([^"]+)"/g)].map(
              (match) => match[1],
            ),
        ),
      ),
    );
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) expect(src).toMatch(GATED_PATH);
  });
});
