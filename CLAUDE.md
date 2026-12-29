@AGENTS.md

# calebksmith.com

Personal portfolio for Caleb Smith — product designer.
Positioning: design systems, production frontend, and AI guardrails for
design-to-code.

The site is a work sample. Every decision should survive the question:
_would an engineer interviewing me respect this?_

The site's copy lives in the code that renders it — see **Content** below.
Architecture: `docs/ARCHITECTURE.md`; rationale per decision: `docs/decisions/`.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind v4 ·
three.js for the homepage map · deployed on Vercel from `main`.

## The site

- `/` is a map of the work: an introduction, a still picture, and three areas.
  Two open a panel, and the studio links to its own site. The 3D version fades
  in over the picture.
- `/work/<slug>` is a case study: slides that fill the window, over an ordinary
  article.
- `/about` holds the résumé. `/style-guide` documents the tokens and components.

How the first two work, and why, is ADR 0011. Read it before changing
`components/map/` or `components/deck/`.

## Rules

These are the same kind of guardrails I maintain on VimUI at work. Follow them.

### Tokens

- All color, type-size, and spacing values resolve to a `--ck-*` custom property
  defined in `app/globals.css`. No raw hex, no `rgb()`, no arbitrary `[13px]`.
- Need a value that doesn't exist? Add it to the token block first, then use it.
- **Colors are paired, not flat.** Every surface has a foreground:
  `background/foreground`, `card/card-foreground`, `muted/muted-foreground`,
  `primary/primary-foreground`, `accent/accent-foreground`. A surface is only
  drawn with a foreground the contrast gate measures — its own pair, or an
  equivalent measured one (see `ck/paired-surface` below). Don't create a token
  just to complete a pair. This is what makes a new theme a value swap.
- `--ck-border` is the decorative hairline; `--ck-input` is a control boundary
  and is held to 3:1. They are separate tokens for that reason.
- Themes are alternate value sets for the same names. The site controls offer
  light, dark, and high contrast: light and dark set `data-mode` on `<html>`
  (defaulting to `prefers-color-scheme`), high contrast sets `data-theme`.
  Every dark set is declared twice — in the media query and under
  `[data-mode="dark"]` — and the two must stay identical.
- The default theme is neutral. Every case study shares one accent, `blue`,
  that sets only the accent pairs (`primary`, `accent`, `ring`), never a
  background. A study page lifts it to `<html>` with `data-surface`; a button
  that opens a study wears it with `data-palette`. It applies in the default
  theme only; high contrast keeps its own values.
- People are one range of blues (`--ck-person-*`), the same in every theme.
- The map and the case studies are styled with CSS modules, sized in container
  units. The same rules hold there, checked by `lib/css-modules.test.ts`: colors
  from tokens, no font size in pixels, no curve of their own. Everything else is
  Tailwind.
- `npm run check:contrast` proves every pair clears AA (AAA for high contrast)
  in every theme, palette, and mode. It reads `globals.css` directly. Run it
  after touching a color.

### Components

- **cksUI (`components/cksui/`) is this site's component library.** Built on
  shadcn/ui patterns — copied-in source, `cva` for variants — restyled onto the `--ck-*` pairs. It is source we own, not a dependency.
  See `components/cksui/README.md` before adding to it.
- Reach for cksUI before writing a one-off. If it isn't there, add it there. A
  scene drawn for one slide belongs in `components/deck/scenes/`.
- One main button per screen. A status never looks like a button, and nothing
  looks clickable unless it is.
- Function components. Named files in kebab-case.
- Every component sets `data-slot`, so the inspector overlay can report what it
  is. Same attribute and meaning as the VimUI convention.
- No hardcoded user-facing strings inside reusable components — pass via props.
  Pages don't write copy inline either; it comes from the dictionary (see
  **Content**).

### Accessibility — non-negotiable

- Semantic HTML. No click handlers on non-interactive elements.
- Everything keyboard-operable, with a visible `:focus-visible` style.
- WCAG AA contrast in every theme and both modes.
- Touch targets ≥ 44px — use `min-h-tap` / `min-w-tap`.
- Honor `prefers-reduced-motion` for every animation and transition.
- Every transition and animation uses a `--ck-duration-*` token (instant,
  fast, base, moderate, slow) and one of two curves: `--ck-ease` for anything
  arriving or answering the pointer, `--ck-ease-move` for something travelling
  between two places already on screen (the inspector, a video flying to a
  phone). No linear motion and no other curves. Exits are shorter than
  entrances. A scene inside a case study sets its own length, on the same two
  curves. See `docs/decisions/0009-motion.md`.
- Tailwind 4 moves elements with the `translate`, `scale`, and `rotate`
  properties. A hand-written `transition-[…]` list names those, never
  `transform`, or the movement snaps.
- Under reduced motion nothing travels; pages and menus keep a short
  cross-fade. Content never waits on an animation to become visible.
  Reduced motion comes from the device or from the Appearance menu's switch
  (`data-motion="reduce"`); the two rule blocks in `globals.css` must stay
  identical, and `lib/motion.test.ts` checks it. A scene shows its finished
  picture, which is also what the server renders.
- `eslint-plugin-jsx-a11y` (strict) runs on lint; do not disable rules to pass.

### Content

- The repo is the source of truth for copy. There is no separate copy document
  to keep in sync. See `docs/decisions/0006-localization.md`.
- **Interface copy** lives in `lib/i18n/messages/<locale>.ts`, never as a
  literal in a page or component. English defines the shape; other locales
  are typed against it. Inline emphasis uses `<code>`, `<strong>`, `<em>` in
  the string, rendered with `<RichText>`.
- **Long-form copy** is MDX per locale, in `src/content/work/<locale>/`.
  Internal links in MDX are written locale-free (`/style-guide`).
- Internal hrefs go through `localizePath(locale, path)`. Server Components get
  the locale from `getLocale()` / `getMessages()` in `lib/i18n/server.ts`.
- Only English is enabled. Do not add Spanish until asked — the content is
  being revised first.
- There are three case studies. Each covers one outcome and the features
  that delivered it. A new feature joins the study it serves rather than
  starting a fourth.
- Case studies have frontmatter: `title`, `role`, `platform`, `timeline`,
  `outcome`, `summary`, `order`. `draft: true` keeps a study out of production
  builds. Titles are `Name: What it is`; the second part is the first slide's
  headline.
- A case study is a set of `<Slide>`s, and its shape comes from its content:
  Daily movement follows one day, Content sharing follows one video, and the
  design system one follows a feature through the build. What they share:
  - It opens on an **overview** (role, platform, timeline, outcome) and a
    picture, then the **problem**, and ends on **impact**.
  - One headline and one or two sentences a slide. Someone who reads only the
    headlines and looks only at the pictures should still follow it.
  - A picture that shows a problem is followed by one that shows the solution.
    Iterations show what failed and why.
  - The controls are in the same place on every slide. The main button says what
    it does there, when that isn't "Next".
  - Impact uses approved figures as `<SlideStat>`s, caveats in the label.
  - A slide has a finished picture without script, because the server renders
    it and that's what a reader without JavaScript gets.
- What a slide shows is a recreation on sample data, a diagram, or a photograph
  with a license, never a cropped gated screen. Where a real screen exists, give
  the slide a `screen`, and people with an access link get a button for it.
- These rules are a starting point. Try a new layout when the story needs it,
  and rewrite the rule in the open if it works.
- Structured records — the résumé, skills, selected work — live as typed data
  in `lib/content/resume/<locale>.ts`.
- Adding a case study should mean adding a file, plus a scene for anything that
  moves in a new way.

### The gate

The rules above that a parser can check are checked: `eslint-rules/ck.mjs`,
run by `npm run lint` and in CI. Don't silence a rule to pass — fix the code, or
change the rule in the open.

- `ck/no-raw-color` — no hex/rgb/palette colors in class strings.
- `ck/no-arbitrary-px` — no `[Npx]`; use the scale or add a token.
- `ck/paired-surface` — a surface is only drawn with a foreground the contrast
  gate measures (`scripts/contrast-pairs.mjs`). Loose on purpose: any measured
  foreground will do, and inheriting the page foreground is fine where that
  pair is measured. Don't invent a token just to make a pair; measure the
  equivalent one instead.
- `ck/require-data-slot` — exported cksUI components set `data-slot`.
- `ck/no-literal-copy` — no words written into page or library markup.
- `ck/transition-names-movement` — transition lists name `translate`, `scale`,
  or `rotate`, never `transform`.

`npm run e2e` runs the main paths in three browsers, scans every slide with axe,
and holds the downloads and the map's drawing steps to a budget
(`e2e/budget.spec.ts`). Don't raise a limit to pass.

What the gate can't judge is the `design-review` skill
(`.claude/skills/design-review/`), and for copy, the `ux-writing` skill
(`.claude/skills/ux-writing/`). The same list is public on the style guide
under Rules — keep them in step when a rule changes.

### Reference material

Employer and client documents are reference only. Read them where they are, or
put them in `private/` (gitignored); never commit them, and never copy them
verbatim — write this site's own version. `npm run check:copy` fails on ticket
keys, private workspace links, and email addresses anywhere in the repo.

## Next.js 16 specifics

This version differs from older App Router code in ways that matter:

- `params` and `searchParams` are **Promises**. Await them.
- Use the generated `PageProps<"/route">` and `LayoutProps<"/route">` types
  rather than hand-writing prop types.
- **Middleware is called Proxy** and lives in `proxy.ts`. There is deliberately
  no `proxy.ts` here: every page is static, and the one thing that needs
  permission, a gated image, is checked in its own route.
- Cache Components (`use cache`) is **not** enabled. That is considered, not an
  oversight; see `docs/decisions/0001`.
- Consult `node_modules/next/dist/docs/` before writing framework code. It is
  the version actually installed.

## What is published

Everything except case studies with `draft: true`. The visitor log is on where
`DATABASE_URL` is set. Screens from inside Vimocity's app are shown only to
people with a personal access link (`npm run access:link`); everyone else sees
the slide without the button that opens them.

The live database may still hold tables from the cover letter system, which was
removed in December 2026. Nothing reads them, and `npm run db:generate` will
want to drop them. Ask before applying a migration that does.

## Voice

Plain and specific. Active voice, sentence case. Say what a thing does rather
than selling it. No filler adjectives. If a sentence could appear on any
designer's portfolio, cut or rewrite it.

**Just enough.** Give the reader enough to know this is real work, and stop
before they feel they've seen everything. A page that leaves a question is one
that gets a message; a page that answers all of them gets closed. Cut supporting
detail rather than moving it lower.

**One writer, three registers.** The homepage, About and 404 are conversational,
the case studies and résumé talk shop like a product team, and the style guide
names the mechanism. The habits are the same in all three:

- Say it once. An outcome doesn't repeat a bullet; a closing line doesn't
  restate the sentence before it.
- "X, not Y" is for a real decision — in a case study, that's the design
  challenge.
- Explicit over clever. A label says exactly what it is ("Made it easy to
  compete", "Designed two challenge types"), and mechanics are described from
  the user's side ("join a team or create your own").
- At most one em dash per paragraph. A period or a colon usually does it.
- One light, true joke per page at most. No closing maxims.
- No "actually", "really", "exactly", or "fully".
- "I" for my decisions, "we" for the team's, and say which.
- American spelling. Curly apostrophes and quotes in anything a reader sees.

**Specific, not stock.** Readers skim past copy that could sit on any site:
stock words (delve, leverage, seamless, robust), "not just X, but Y", em dashes
in pairs, paragraphs that each end on a tidy consequence, lists that are all
the same shape, sentences that are all the same length. The fix is specifics:
the real figure, the real name, the detail only Caleb would know.
`check:copy` catches the stock words, the formula, and doubled em dashes; the
rhythm is the `ux-writing` skill's job. Don't swap one formula for another.

**One name per thing.** The homepage says "Product designer". The Vimocity role on
the résumé is Senior Product Designer. Vimocity is a workplace health and
safety platform for utility companies. Its web app is the **web portal** (the
team's word, so it isn't confused with the mobile app); the Windows app is
**V-minder**, introduced as "V-minder, the Windows app". People are **workers**,
**crew leaders**, **safety leaders**, and **admins**; a **customer** is the
organization that buys. Modern Trailhead is Caleb's **studio**. The Daily 5 is
done, completed, or logged — never "come back to" or "finished".

Fine to use: double diamond, atomic design, generative and evaluative research,
design tokens, component library. Avoid `cva`, `semver`, and other library- or
spec-level terms in user-facing copy — say "style variants," "versioned
releases."

Metrics in copy are approved and defensible. Do not invent or extrapolate.
One number, one meaning: "over 95%" is always the share of prototyped frontend
code that reaches production, wherever it appears. Product metrics are figures
Caleb has approved for publication; keep their caveats attached to the numbers.
No headcounts — not of users, and not of the team.

**This code is published.** The repo is private, but its files are copied to
the public snapshot (see **Public snapshot**). Source material stays out of it: internal reports,
analytics exports, raw data, and anything else from an employer. Only the
approved figures, as they appear in the copy, are committed. Employer product
metrics appear as percentages, ratios, or multiples — never raw counts of
users, organizations, or events. The one exception is the company-scale line
on the résumé (~50,000 users across 75+ organizations).

**Library-level terms belong in the style guide**, and in About's note on how the
site is built, because there naming the tool is the information. Everywhere else
the rule above holds.

**Frontend is one word.** Not "front-end", not "front end" — in body copy, labels,
frontmatter, and spec rows alike. No exceptions — `npm run check:copy` enforces
it across `app`, `components`, `lib`, `src`, and `docs`.

## Public snapshot

This repository is private. `calebksmith/calebksmith.com` is the public copy of
`main`: one commit per refresh, with no history, branches, or pull requests. The
footer, the résumé, and the guardrails case study link there. Vercel deploys
from this repository only, so pushing to the snapshot never changes the site.

The snapshot is refreshed only when Caleb asks. After every merge to `main`,
the **Public snapshot** workflow (`npm run check:snapshot`) compares `main` with
the snapshot and comments on the merged pull request:

- **"No snapshot refresh is needed with this merge."**, when only copy (`lib/i18n/messages/`, `lib/content/resume/`,
  `src/content/`) or upkeep (dependencies, CI, tests) changed. Copy is live on
  the site the moment it deploys.
- Otherwise, a **case for refreshing** (pages added or removed, new components,
  the README or this file, the guardrails, other code) and a **case for
  waiting** (a small code change with nothing new), so Caleb can decide.

When you merge a PR or see that comment, tell Caleb the verdict in one line. To
refresh: check the files that changed since the snapshot for anything from an
employer, then push one commit holding `main`'s tree to the snapshot's `main`,
with the snapshot's current commit as its parent.

## Before opening a PR

```
npm run check:contrast
npm run check:copy
npm run typecheck
npm run lint
npm test
npm run build
npm run e2e
```

After changing anything in `components/map/scene/`, run `npm run capture:map` and
commit the pictures. After changing a slide that a homepage feature card flips
through, do the same with `npm run capture:stops`, which needs the site running.
Then: dark mode checked with the theme flipped, keyboard pass through every
interactive element, Lighthouse accessibility and performance ≥ 95.

## Do not

- Add a dependency without a clear reason it beats writing it.
- Use `localStorage` or any browser storage. Cookies or server state only.
- Install a UI library. cksUI is the UI — copied-in source we own is the point.
- Put a screenshot from behind Vimocity's login in the repository. Screens
  anyone can open without an account (the login, a shared playlist, the public
  Storybook at vimui.vimocity.com) are ordinary images, allowlisted in
  `lib/content/integrity.test.ts`. Everything else is a slide's `screen`, served
  from the private Blob store. See `docs/decisions/0007-gated-screens.md`.
