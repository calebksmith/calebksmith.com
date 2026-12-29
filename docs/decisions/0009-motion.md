# 0009 — One motion system

**Status:** accepted · **Date:** 2026-12-03

## Context

The layout and motion pass (#56) added card entrances, a hover lift, page
transitions, and a medal morph. On the live site the cards didn't seem to fade
in and page changes felt abrupt. Three causes:

- **Movement snapped.** Tailwind 4 moves elements with the individual
  `translate`, `scale`, and `rotate` properties. The hand-written transition
  lists named `transform`, so only opacity and color eased. The entrance read as
  an opacity blink, and the lift, the arrow nudge, and the button press jumped.
- **Pages had an empty frame.** The old page left in 120ms and the new one
  started only after it had gone. The root (ground and footer) cross-faded on
  the browser's default timing, out of step with the content.
- **Unpaired medals floated.** Every card's medal is named for the morph, so the
  medals you didn't click were captured too and faded above the page on the
  browser's default clock.

Three durations and one curve also left no way to say "this is leaving" or
"this is travelling across the screen".

## Decision

**Five durations, two curves**, in `app/globals.css`:

| Token                    | Value | Used for                                     |
| ------------------------ | ----- | -------------------------------------------- |
| `--ck-duration-instant`  | 100ms | A press                                      |
| `--ck-duration-fast`     | 160ms | Hover, focus, and every exit                 |
| `--ck-duration-base`     | 240ms | Lift, arrow nudge, underline, a menu opening |
| `--ck-duration-moderate` | 320ms | A page arriving, the inspector sliding       |
| `--ck-duration-slow`     | 400ms | A card's entrance, the medal morph           |

`--ck-ease` (`cubic-bezier(0.2, 0.6, 0.2, 1)`) is for anything arriving or
answering the pointer. `--ck-ease-move` (`cubic-bezier(0.65, 0, 0.35, 1)`) is
for an element travelling between two places already on screen: something
already visible that starts at full speed looks thrown.

**Exits are shorter than entrances.** Nobody waits to watch something leave.

**Page changes overlap.** The old page fades on `fast` and drifts 4px the way
you are going. The new one fades and rises 8px on `moderate`, starting halfway
through the exit. The header holds still. The root follows the same clock.
Anything named with no partner on the other page leaves and arrives with its
page.

**The browser's Back button cuts.** React applies back and forward navigations
synchronously so it can restore the scroll position, and on a phone the
swipe-back gesture already animates; a second motion on top would fight it. In-
site back links (the home crumb, the logo) use the mirrored page transition.

**What is already on screen is not re-introduced.** A card that is in view
when its page arrives, as when you come back to a restored scroll position, is
shown at once. The page transition was its entrance.

**Menus hang from their triggers**, with CSS anchor positioning and the old
pinned positions as the fallback. They grow 2% out of the trigger's corner on
`base` and fade out on `fast`.

**The inspector is on the right** and slides in as a view transition of its
own type (`inspector`), so the page narrows in one cross-fade instead of
re-laying out every frame.

**Reduced motion keeps fades, drops travel.** No rise, drift, lift, morph, or
slide. Pages and menus keep a `fast` cross-fade, because opacity is not
movement and a hard cut reads as a glitch. Card entrances don't play at all:
content never waits on an animation.

**Case studies slide in as you read** (Dec 2026). Headings, pictures, rows,
figures and stats carry `data-reveal`; one observer per page
(`ScrollReveal`) marks each as it reaches the viewport, and it rises 1.5rem
and fades in on `slow`, `--ck-ease`, once. Elements arriving together stagger
by 60ms, up to four. Nothing is hidden until the observer has looked once and
marked what is already on screen, so no-JS, print, and reduced motion see the
page as it is. This replaced the idea of a weighted, scroll-jacked page: the
reader keeps control of the scroll, and the page still has a pace.

**Reduce motion is also a site setting** (Dec 2026). The Appearance menu has a
"Reduce motion" switch that sets `data-motion="reduce"` on `<html>` and a
cookie. The reduced-motion rules are declared twice, under the media query
and scoped to that attribute, and `lib/motion.test.ts` fails if they drift.
The switch only adds stillness: when the device asks for it, the switch shows
on and can't be turned off.

**The gate checks the bug that started this.** `ck/transition-names-movement`
fails any `transition-[…]` list that names `transform`.

## Consequences

- The style guide's Motion section reads all seven tokens off the running page,
  plots both curves, and lists the four moves and five transitions with their
  timings. The components on the site are the specimens, as before.
- A new transition picks a duration by what it does (respond, leave, arrive,
  travel), not by how it looks in isolation.
- Browsers without view transitions or anchor positioning get the same content
  with no transition and the pinned menu position.

**Amended 2026-12-22:** the homepage and the case studies were rebuilt (ADR
0011), and three things here went with the old ones: the medal morph, the card
entrances, and `data-reveal`. The tokens, the curves, the page transition and
the reduced motion rules stand.

- **Slides** follow the rule for pages. The old one leaves on `fast` the way
  you're going, and the new one arrives from the other side on `slow`: its words
  first, then its picture.
- **Scenes keep their own time.** A crew stretching, or a video flying to a
  phone, is a small film. Its length comes from the story, on the same two
  curves. Each scene ends on a finished picture and stays there.
- **Under reduced motion a scene shows that finished picture**, which is also
  what the server renders. The map's belt and truck stand still, and the camera
  cuts from one area to the next.
- **Script starts few movements itself.** An element flying between two places
  that are only known once they're measured reads the same tokens through
  `components/deck/motion.ts`.
- `lib/css-modules.test.ts` fails on a curve written by hand in a CSS module.
