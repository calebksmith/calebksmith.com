# calebksmith.com

Personal site for Caleb Smith, product designer. It's also a work sample: a 3D
map for a homepage, case studies you click through, and the tokens, components
and checks that hold them together.

**Live:** [calebksmith.com](https://calebksmith.com) ·
**What it's built from:** [/style-guide](https://calebksmith.com/style-guide) ·
**Why it's built this way:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

```bash
npm install
npm run dev          # http://localhost:3000
```

No environment variables are needed. The ones in `.env.example` turn on the
visitor log and the screens behind an access link.

---

## The idea

**The page works before the 3D arrives, and without it.** The homepage is HTML
and a still picture with working buttons. The 3D map loads after the page has
finished and fades in over the picture at the same angle. A browser that can't
draw it smoothly keeps the picture, and one that's saving data never downloads
the code. [ADR 0011](docs/decisions/0011-map-and-decks.md) has the details.

**A case study is an article with a style on top.** Every slide is on the page
in order, with its finished picture. That's what a search engine, a printer,
and a browser without JavaScript get. The slides are CSS over the same HTML.

**Every color, size, and duration resolves to a `--ck-*` token.** A hex value in
a component fails the build. Themes are alternate value sets for the same
names, which is what makes the high-contrast theme a value swap instead of a
rewrite.

**Accessibility is a gate.** WCAG AA everywhere, AAA in the high-contrast theme,
44px targets, reduced motion honored by every animation, and a scan of every
slide in light, dark, and high contrast on every pull request.

## Checks

```bash
npm run check:format     # prettier
npm run check:contrast   # every token pair, 3 themes × 2 modes
npm run check:copy       # copy conventions the linter can't see
npm run typecheck
npm run lint
npm test                 # vitest
npm run build
npm run e2e              # playwright, against the build
npm run lighthouse       # five pages, three runs each
```

CI runs all of them on every pull request.

**`check:contrast`** parses `globals.css` and computes WCAG ratios, so the gate
reads the same file the site is styled with.

**`check:copy`** catches what style guides lose to: one spelling of "frontend",
the house names for things, stock phrasing, and anything internal. What it can't
judge, the `ux-writing` skill walks through.

**`npm test`** covers the color math, the parsers, the map's quality rules, and
the content's own integrity: every link and picture in a case study resolves,
and every stop the homepage points at is a slide that exists.

**`npm run e2e`** runs the main paths in Chrome, Firefox, and Safari's engine,
on a desktop and a phone. Three things are only checked here:

- Every slide and every area of the map passes axe, in all three themes.
- The downloads and the map's drawing steps stay inside their budgets.
- Nothing logs an error or asks for a file that isn't there.

**Lighthouse** scores five pages on its mobile profile, a mid-range Android on
throttled 4G. Accessibility, best practices, and SEO fail the build below 100.
Performance fails below 85: the score moves with how busy the test machine is,
so the budgets above are the hard limit. Scores land in the job summary on every
run.

## Gated screenshots

```bash
npm run access:link -- "Jane Doe, Acme" 30   # a personal link, 30 days
npm run access:list                            # who has one, and its status
npm run access:revoke -- <id>                  # cut one off
npm run media:upload                           # private/media/ → the Blob store
```

Screens from inside Vimocity's app aren't in this repository. They sit in a
private Blob store and are shown only to someone holding a personal link: a
signed token, so no database and no form. They get a "See the real screen"
button on the slides that have one. Everyone else sees the slide without it, and
their browser never requests the image. ADR 0007 has the reasoning.

## Layout

```
app/[lang]/        the pages: home, work/[slug], about, style-guide
app/access, api/   access links, gated images, the visitor log
components/map/    the homepage map; scene/ is the 3D part, loaded on its own
components/deck/   the case study slides; scenes/ is what moves inside them
components/cksui/  the component library, copied-in source
lib/               content, i18n, tokens, access links, the visitor log
src/content/work/  the case studies, in MDX
e2e/               browser tests and budgets
scripts/           the checks, and the tool that draws the map's still picture
docs/decisions/    architecture decision records
```

Copy lives in the repo: interface strings in `lib/i18n/messages/`, case studies
in `src/content/work/<locale>/`, the résumé in `lib/content/resume/`. English is
served at bare paths; other locales get a prefix. See ADR 0006.

**cksUI** is built on shadcn/ui's patterns, copied-in source with `cva` for
variants, and every value rewritten onto the tokens. The rules above can hold it
because the source is here.

**The inspector** (_Inspect this page_, in the style guide) reads computed
styles off any element and resolves them _backwards_ to token names. Anything
that resolves to no token is a violation, and the panel says so.

## Deliberately absent

- **No UI library.** Installing one would run a second design system beside this
  one.
- **No CMS.** The content layer reads files when the site is built.
- **No committed PDF résumé or link preview.** Both would be second copies of
  content that lives elsewhere. Both are generated.
- **No browser storage.** Theme preference is a cookie, read by a script before
  first paint, so there is no flash.
- **Cache Components are off.** See `docs/decisions/0001`.

## Gotchas

- **The dev server serves stale CSS after a `globals.css` change.** Verify CSS
  changes against `npm run build` output.
- **After changing `components/map/scene`, run `npm run capture:map`** and commit
  the pictures, or the still picture and the 3D map will disagree.
- **A machine with no graphics chip keeps the still picture.** Add `?map=3d` to
  see the 3D map there anyway, slowly.
- **A case study with `draft: true` shows only in development.**
- **Route types (`PageProps<>`, `LayoutProps<>`) are generated.** `npm run
typecheck` runs `next typegen` first. Bare `tsc --noEmit` does not.
- **Tailwind v4's spacing scale is a single multiplier**, not a named map. A
  `--spacing-foo` theme key silently generates no utility. Use `@utility`.
- **`eslint-config-next` already registers the jsx-a11y plugin.** Spreading the
  whole `jsx-a11y` flat config re-registers it and errors; spread only `.rules`.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind v4 ·
three.js · Drizzle + Neon · Vercel Blob · Playwright · deployed on Vercel from
`main`.

Conventions and constraints are in `CLAUDE.md`, which is written for whoever
works on this next, human or otherwise.
