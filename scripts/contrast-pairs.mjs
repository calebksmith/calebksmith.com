/**
 * Every surface/foreground pair the site uses, and therefore every pair that is
 * measured.
 *
 * Shared by two gates: `check-contrast.mjs` measures each pair in every theme
 * and mode, and the `ck/paired-surface` lint rule accepts a surface only when
 * it is drawn with one of these foregrounds. A combination that is not listed
 * here is neither measured nor allowed — adding it here is how it becomes
 * both.
 */

/**
 * `border` is deliberately not gated. WCAG 1.4.11 governs the boundary of a UI
 * component and graphics needed to understand content — not a decorative
 * hairline between rows. `input` is the control boundary and is gated at 3:1.
 * That distinction is the entire reason they are separate tokens.
 */
export const PAIRS = [
  ["background", "foreground"],
  ["card", "card-foreground"],
  // The raised surface: menus, panels, and every hover. It carries whatever
  // the surface beneath it carried, so it is measured with each of those.
  ["raised", "raised-foreground"],
  ["raised", "foreground"],
  ["raised", "muted-foreground"],
  ["raised", "primary"],
  ["muted", "muted-foreground"],
  ["primary", "primary-foreground"],
  ["accent", "accent-foreground"],
  // Hover surfaces are held to the same standard as the surfaces they replace.
  // A button that becomes unreadable for as long as the pointer is on it is
  // unreadable exactly when someone is trying to read it.
  ["primary-hover", "primary-foreground"],
  ["accent-hover", "accent-foreground"],
  // What powers the pipeline, in the colors those things have on the map.
  ["tool-system", "tool-foreground"],
  ["tool-between", "tool-foreground"],
  ["tool-agents", "tool-foreground"],
  // The people in the case studies: a shade each, one dark text for all five.
  ["person-field", "person-foreground"],
  ["person-lead", "person-foreground"],
  ["person-desk", "person-foreground"],
  ["person-admin", "person-foreground"],
  ["person-safety", "person-foreground"],
  // An interactive case study's sky, at the top and at the horizon: its text
  // sits anywhere between the two.
  ["sky-dawn", "sky-foreground"],
  ["sky-dawn", "sky-muted-foreground"],
  ["sky-dawn-low", "sky-foreground"],
  ["sky-dawn-low", "sky-muted-foreground"],
  ["sky-morning", "sky-foreground"],
  ["sky-morning", "sky-muted-foreground"],
  ["sky-morning-low", "sky-foreground"],
  ["sky-morning-low", "sky-muted-foreground"],
  ["sky-noon", "sky-foreground"],
  ["sky-noon", "sky-muted-foreground"],
  ["sky-noon-low", "sky-foreground"],
  ["sky-noon-low", "sky-muted-foreground"],
  ["sky-dusk", "sky-foreground"],
  ["sky-dusk", "sky-muted-foreground"],
  ["sky-dusk-low", "sky-foreground"],
  ["sky-dusk-low", "sky-muted-foreground"],
  ["sky-clear", "sky-foreground"],
  ["sky-clear", "sky-muted-foreground"],
  ["sky-clear-low", "sky-foreground"],
  ["sky-clear-low", "sky-muted-foreground"],
  ["sky-plain", "sky-foreground"],
  ["sky-plain", "sky-muted-foreground"],
  ["sky-plain-low", "sky-foreground"],
  ["sky-plain-low", "sky-muted-foreground"],
  ["sun", "sky-foreground"],
  ["sun", "sky-muted-foreground"],
  ["sky-night", "sky-night-foreground"],
  ["sky-night-low", "sky-night-foreground"],
  // The product's own screens, redrawn. Same in every mode. Inside a screen
  // the page's tokens are remapped to these (parts.module.css), so a button or
  // a card drawn there is measured here too.
  ["screen", "screen-foreground"],
  ["screen", "screen-muted-foreground"],
  ["screen", "screen-primary"],
  ["screen", "screen-input"],
  ["screen-muted", "screen-foreground"],
  ["screen-muted", "screen-muted-foreground"],
  ["screen-primary", "screen-primary-foreground"],
  ["screen-accent", "screen-foreground"],
  ["screen-accent", "screen-muted-foreground"],
  ["screen-accent", "screen-accent-foreground"],
  ["screen-positive", "screen-positive-foreground"],
  ["screen-negative", "screen-negative-foreground"],
  ["screen-warning", "screen-warning-foreground"],
  ["screen-accent-foreground", "screen"],
  ["screen-negative-foreground", "screen"],
  // The controls drawn on a dark video frame.
  ["device", "screen-primary-foreground"],
  ["background", "muted-foreground"],
  // The accent as text on the page: links, eyebrows, and the current item.
  ["background", "primary"],
  ["muted", "primary"],
  ["background", "input"],
  ["background", "ring"],
  ["background", "border"],

  // The style guide's source panel highlights JSX on the card surface using
  // tokens that already exist, rather than introducing a syntax palette. These
  // are those combinations, gated here so the highlighter cannot quietly stop
  // being legible when a theme value changes.
  ["card", "primary"],
  ["card", "accent-foreground"],
  ["card", "muted-foreground"],

  // Containers that set the card surface and let their text inherit the page
  // foreground rather than naming card-foreground. The two hold the same value
  // in every theme today; measuring the pair keeps that true rather than
  // assumed, without a token that exists only to be paired.
  ["card", "foreground"],

  // The current item in the style guide's section index, and inline code. Muted fill, full-strength text: the emphasis is
  // the point, so it is measured rather than swapped for the muted foreground.
  ["muted", "foreground"],
];

/**
 * Text on glass: a see-through surface over the map, which is always moving.
 * Each is measured on the pane over pure black and pure white, the darkest and
 * lightest things that could pass behind it.
 */
export const GLASS_PAIRS = [
  ["glass", "glass-foreground"],
  ["glass-hover", "glass-foreground"],
];
