/**
 * The site's motion tokens, for the few movements script has to start itself:
 * something flying between two places that are only known once they're
 * measured. Everything else is CSS.
 */
const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export const motion = {
  /** Arriving, or answering the pointer. */
  ease: () => token("--ck-ease"),
  /** Travelling between two places already on screen. */
  move: () => token("--ck-ease-move"),
  slow: () => parseFloat(token("--ck-duration-slow")),
  base: () => parseFloat(token("--ck-duration-base")),
};
