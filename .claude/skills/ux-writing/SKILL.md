---
name: ux-writing
description: Senior UX writer's pass over this site's copy — audits or revises the homepage, case studies, résumé, and style guide against the voice in CLAUDE.md, so the site reads as one writer. Use when asked to "audit the copy", "check the voice", "clean up the writing", "run a UX writing pass", or before merging a change that adds or rewrites copy.
---

# UX writing

The standard is CLAUDE.md: **Content** (where copy lives, the case study shape)
and **Voice** (just enough, one writer in three registers, one name per thing).
If this file and CLAUDE.md disagree, CLAUDE.md wins — fix this file.

Audit first, and propose before rewriting. Copy is Caleb's voice; a change he
hasn't seen is a change he has to re-read anyway.

## 1. Scope

- A change: `git diff origin/main...HEAD` over `lib/i18n/messages/`,
  `lib/content/resume/`, and `src/content/`. Labels inside a slide's scene are in
  the dictionary, under `scenes`.
- A full audit: every one of those files.
- Check which branch holds the newest copy before auditing. Stacked branches
  are common here; auditing a stale one wastes the pass.

## 2. Run the gate

`npm run check:copy` catches the mechanical part: spelling, house terms, curly
apostrophes, internal material. Fix those first; the rest of this review is
what it cannot see.

## 3. Read as the reader

Read each page once as a hiring manager with a minute to spare, then once as an
engineer who opened the style guide on purpose. Note where either would stop.

**Just enough**

- The first slide (title, role, platform, timeline, outcome) tells the story on
  its own.
- One headline and one or two sentences a slide. If the picture says it, the
  sentence goes.
- One proof per point. A sentence that supports a point already proven is cut,
  not moved lower.

**One writer**

- The register fits the surface: conversational on the homepage, About and 404,
  product team in case studies and the résumé, mechanism in the style guide.
- No closing maxims. "X, not Y" only for a real decision. At most one em dash per
  paragraph. One light joke per page at most.
- "I" for Caleb's decisions, "we" for the team's. No passive voice hiding who
  did it.
- Library names and acronyms only in the style guide and About's note on the site.

**Specific, not stock**

Generic copy is the copy a reader skims, and none of it is fixed by a word swap.

- Stock words and "not just X, but Y" are caught by `check:copy`. Replace them
  with the specific thing, not a synonym.
- Vary the shape. Not every list has three items, and not every sentence ends on
  ", so …".
- Vary the length. A short sentence after a long one reads as a person
  talking.
- Prefer specifics to summaries: a figure, a name, a Tuesday in February. A
  sentence that could close any case study is the one to cut.
- Keep Caleb's own phrasing from dictation where the meaning is clear. It is
  the least generic writing on the site.
- Don't swap one formula for another. Forced slang or a new pet phrase reads
  as generic as the habit it replaced.

**One name per thing**

- Every name matches CLAUDE.md's list: the title, Vimocity, the web portal,
  V-minder, the people, the studio, the Daily 5 verbs.
- "Over 95%" is always the share of prototyped frontend code that reaches
  production. Every other figure is approved, with its caveat beside it.

**Shape** (case studies)

- Overview, problem, the story, impact. The headlines alone tell it in order.
- The main button says what it does on that slide when it isn't "Next".
- Iterations say what failed and why, in a sentence.
- Every figure on the impact slide has its caveat in its label, and the outcome in
  the frontmatter matches one of them.
- Labels inside a scene are as short as the real product's. They are sample data,
  so no customer, colleague, or real count.

**Pictures**

- The sentence says what the picture can't, and the picture isn't described back.
- No Vimocity IP: recreations on sample data, public screens, or a photograph with
  a license.

## 4. Report

Group findings by severity, worst first: facts that conflict, then structure,
then voice, then polish. Quote the line and give `file:line`. For each, say
what the reader loses, and propose the rewrite.

Ask Caleb only what the repo can't answer: titles, which figure means what, who
did what. Never invent a credit, a team size, a research finding, or a cause.
