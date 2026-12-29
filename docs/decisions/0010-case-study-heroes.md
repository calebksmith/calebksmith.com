# 0010 — Case study heroes, recreated on sample data

**Status:** accepted · **Date:** 2026-12-08

## Context

Most case studies open on text, and their first picture is often a locked
frame (0007). A visitor without an access link never sees the visual design,
which is most of what a product design case study is for.

## Decision

**A hero is a recreation, not a capture.** Each one is rebuilt from the public
VimUI Storybook's components, with sample content and no customer, colleague,
or Vimocity branding. Because nothing in it comes from behind the login, it is
an ordinary public file in `public/media/heroes/`, named on the allowlist in
`lib/content/integrity.test.ts`.

**It says what it is.** The caption reads as a representation of the design
and points to the access request. A browser that opened an access link is
told the real screens are further down instead.

**It promises only what the page delivers.** A hero shows UI that the gated
screenshots on the same page also show, so a reader with a link never looks
for a screen that isn't there. Check the hero against the gated figures' alt
text before shipping one.

**Two layouts.** `split` sits beside the title, for a few components at
520 × 440; `full` takes the content width under the title, for a whole screen
at 1072 × 560. Both are exported at 2x as WebP with a clear ground, so the
frame's primary color shows through: forest green in light mode, sage in
dark, so the hero stands apart from the page in both.

## Consequences

- A hero is three frontmatter keys: `hero`, `heroAlt`, `heroLayout`. The
  parser rejects one without the others.
- When a gated screenshot is replaced, its hero may need to change with it.
- The source compositions live outside the repository; only the exported
  files are committed.

**Amended 2026-12-22:** the hero is the picture on a study's first slide, a
`<SlidePicture>` in the MDX instead of frontmatter, and there is one layout.
Each study's pictures are in a folder named after it, in `public/media/`. There
is no caption, because the slides after it are recreations too.
