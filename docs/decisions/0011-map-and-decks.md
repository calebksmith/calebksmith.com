# 0011 — A map for a homepage, and case studies as slides

**Status:** accepted · **Date:** 2026-12-22

## Context

The old homepage was a grid of cards that led to three long pages. The work it
describes is interactive, and the pages described it in words. In December I
tried two prototypes: a small 3D world that shows how a feature goes from an
idea to someone's phone, and case studies you click through instead of scroll.
Both said more with less reading, so they became the site.

They also brought the two things most likely to make a site bad: a 3D library,
and pages that take over the window. The prototype homepage drew about 1,550
objects a frame and took 13 seconds to appear on a slow phone connection.

## Decision

**The picture comes first.** The homepage is HTML: an introduction, a still
picture of the map, three area buttons, and a panel of links for each area that
opens. Content Studio doesn't: it's a link to the studio's own site. The 3D
version is loaded after the page has finished, drawn at the same angle, and
faded in over the picture. Nobody waits for it, and nothing is only in it.

**Some browsers keep the picture.** `capable.ts` decides before any 3D code
downloads: no WebGL 2, a processor doing a graphics chip's job, data saver, or
a 2G connection. The buttons, the labels and the panels are the same either
way. The picture is drawn from the 3D scene by `npm run capture:map`, so the
two match.

**It steps down when it's slow.** `quality.ts` times the frames. If they run
long, it draws fewer pixels, then stops moving the shadows, then goes back to
the picture. It never steps back up. Drawing stops when the tab is hidden, and
under reduced motion the map only draws when you move it.

**Few drawing steps.** `bake.ts` merges everything that stands still by
material, and `kit.ts` draws repeated parts as instances. That took a frame
from about 1,550 steps to 16. A phone's graphics chip is held up by the number
of steps long before the number of triangles.

**A case study is an article with a style on top.** The MDX is a list of
`<Slide>`s, and the server renders every one, in order, with its finished
picture. That page is what a search engine, a printer, and a browser without
JavaScript get. The slides are a `data-view` attribute and a block of CSS, so
there is one source and nothing to keep in step. "One page" shows the article
to anyone, and so does a window too small for a slide.

**The slide is in the address.** `/work/daily-movement#desk` opens on that
slide, which is how the homepage links into the middle of a study. Moving
between slides replaces the address rather than adding to the history, so the
browser's Back button leaves the study in one press.

**Nothing takes over the scroll.** Slides move with buttons, the timeline,
arrow keys, and a swipe.

**CSS modules for the map and the decks.** The rest of the site is Tailwind.
These two size everything in container units, against a slide or a phone drawn
inside one, and lean on container and state queries that read badly as a
string of classes. They hold to the same rules: `lib/css-modules.test.ts` fails
on a raw color, a font size in pixels, a curve of its own, or a token that
doesn't exist.

**The limits are tests.** `e2e/budget.spec.ts` fails a pull request that goes
over any of these:

| What                                  | Limit  | At launch     |
| ------------------------------------- | ------ | ------------- |
| Script a page downloads, compressed   | 200 KB | 160 to 181 KB |
| The first picture                     | 100 KB | under 100 KB  |
| 3D code, compressed, on the homepage  | 200 KB | 172 KB        |
| Drawing steps a frame                 | 40     | 16            |
| 3D code downloaded with data saver on | none   | none          |

## Consequences

- three.js is the site's largest dependency. Writing the same thing against
  WebGL directly would be smaller, and I'd be maintaining a renderer.
- Changing anything in `components/map/scene` means running
  `npm run capture:map` and committing the two pictures. Changing a slide that
  a feature card flips through means the same with `npm run capture:stops`.
- Smoothness can't be measured in CI, which has no graphics chip. The number of
  drawing steps stands in for it, and the last check is a real phone.
- A new case study is an MDX file made of slides. A slide that needs a new
  moving picture needs a component in `components/deck/scenes/`.
- The area buttons repeat what a click on the map does. In the first user test,
  someone opened one area and couldn't tell how to reach another.
