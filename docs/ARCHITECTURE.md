# How this site is built, and why

A stack list says what I installed. This says what the alternatives were and
what each choice cost.

Per-decision records: [`docs/decisions/`](./decisions/). Working rules the
codebase is held to: [`CLAUDE.md`](../CLAUDE.md).

---

## Shape

```
Visitor                              Someone with an access link
   │                                             │
   │                                    /access/[token] sets a cookie
   │                                             │
[lang]: every page is static HTML                │
   /                 the map                     │
   /work/[slug]      a case study as slides ─────┤ the same page, with a
   /about            résumé                      │ "See the real screen" button
   /style-guide      tokens and components       │
   │                                             ↓
   │                                   /api/media/[...path]
   ↓                                   checks the token, then reads
/api/view                              the private Blob store
one row per page view → lib/repositories/ → Neon Postgres
```

Nothing a visitor sees depends on the database. If it's down, a visit goes
uncounted.

## Decisions

**Server Components by default.** Pages are read, not personalized, so they're
rendered when the site is built. Client components go where an interaction
needs one: the map, the slides, the header's settings, the inspector. Both big
ones render complete HTML on the server first, and only then wake up.

**A picture first, then 3D.** The homepage works as HTML and a still picture.
The 3D map is a separate download that starts after the page has finished, and
only on a device that can draw it. [ADR 0011](./decisions/0011-map-and-decks.md)
has the limits it's held to and what happens on a slow phone.

**three.js, used directly.** React Three Fiber would let the scene be written as
components. The scene is built once and then mostly merged into a few large
pieces, so there'd be little left for React to manage, and it would add to the
download. The scene is plain TypeScript in `components/map/scene/`, behind a
small interface (`stage.ts`) that the React side talks to.

**One source for a case study.** The interactive version and the readable one
are the same HTML with a different stylesheet. Two versions would drift, and
the one nobody opens would be the one that's wrong.

**Tailwind v4, configured in CSS.** Tokens and the utility namespace sit in one
file, so they can't drift. Every color, radius, and duration resolves to a
token. Dark mode is defined per token. The map and the slides use CSS modules
instead, because they're sized in container units and state queries that read
badly as a string of classes. A test holds those files to the same tokens.

**A component library I own, not one I installed.** cksUI lives in this repo,
built on shadcn/ui's patterns, with every visual value rewritten onto the
`--ck-*` pairs. shadcn isn't a library you install. It's source you copy in and
own, which is what makes it compatible with building the UI here.

`/style-guide` documents it by importing the real components and rendering them
live, with every measured value read off the running page. A broken component
breaks visibly there.

**Neon over Supabase.** Supabase's real advantage is auth and row-level
security, and this site has no accounts. Free-tier Supabase also pauses after
about a week idle. Gave up: a table-editing UI and file storage.

**Drizzle over Prisma.** Lighter runtime, no codegen in the deploy path,
migrations as plain SQL committed and reviewable. One file knows the database is
Neon. Switching is that file plus a driver swap.

**The link is the credential.** Real screens from Vimocity's app are shown to
people I've sent a personal link. The link is a signed token with a name and an
expiry, so there's no account to make and nothing to look up. Anyone holding it
can use it, which is why links run out after 30 days and each one can be
revoked. The server checks the token on every image, and a refusal looks the
same as a missing file.

**A visitor log, minimal on purpose.** "Did they open it" is useful, but the
visitor is often someone in a hiring process who consented to nothing. No
cookies, no fingerprinting, no third-party analytics. A daily salted hash
instead of an IP, and the location Vercel's edge already infers. It's read from
the terminal with `npm run analytics:report`, never from a page on the site
(ADR 0008).

## Taken out

- **Cover letters, sign-in, and an admin area** (ADR 0003 and 0005). Letters go
  out as PDFs with the application. The code is in the history, and the tables
  may still be in the live database, unread.
- **The colophon.** The About page has a short note in its place.
- **Most of the style guide.** It documented components that left with the old
  pages.

## Deliberately not built

- **Cache Components.** Every page is static, so there's nothing to cache by
  hand (ADR 0001).
- **A frame rate test.** CI has no graphics chip, so a number from it would be
  about the test machine. The number of drawing steps is tested instead, and a
  real phone is the last check.

## Running it

```bash
npm install
npm run dev
```

The checks, and what each is for, are in the [README](../README.md#checks).
