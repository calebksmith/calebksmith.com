import { within } from "./parts";

const PIECES = 110;
/** Blues from the site, and a little of the trophy's gold. */
const COLORS = [
  "var(--ck-screen-primary)",
  "var(--ck-person-admin)",
  "var(--ck-person-desk)",
  "var(--ck-screen)",
  "var(--ck-sky-night)",
  "var(--ck-tool-between)",
];

const between = (low: number, high: number) =>
  low + Math.random() * (high - low);

/**
 * Confetti that starts at `from`, spreads over the whole of `room`, falls out
 * of it, and is gone in about three seconds.
 */
export function throwConfetti(room: HTMLElement, from: Element) {
  room.replaceChildren();
  const start = within(room, from);
  const { clientWidth: width, clientHeight: height } = room;
  const reach = Math.max(width * 0.55, height * 0.6);

  const falls = Array.from({ length: PIECES }, (_, index) => {
    const piece = document.createElement("i");
    const size = between(7, 15);
    piece.style.cssText = `
      width: ${size}px;
      height: ${size * (index % 3 ? 0.5 : 1)}px;
      border-radius: ${index % 5 ? 1.5 : 9}px;
      background: ${COLORS[index % COLORS.length]};
    `;
    room.append(piece);

    const angle = -Math.PI * between(0.04, 0.96);
    const distance = between(0.25, 1) * reach;
    const x = start.x + Math.cos(angle) * distance;
    const y = Math.max(-20, start.y + Math.sin(angle) * distance * 0.8);
    const spin = between(-450, 450);
    return piece.animate(
      [
        {
          transform: `translate(${start.x}px, ${start.y}px) scale(0.3)`,
          easing: "cubic-bezier(0.1, 0.7, 0.3, 1)",
        },
        {
          transform: `translate(${x}px, ${y}px) rotate(${spin / 2}deg)`,
          offset: 0.32,
          easing: "cubic-bezier(0.5, 0.1, 0.8, 0.7)",
        },
        {
          transform: `translate(${x + between(-80, 80)}px, ${height + 30}px) rotate(${spin}deg) rotateX(${spin * 2}deg)`,
        },
      ],
      { duration: between(2300, 3400), fill: "both" },
    ).finished;
  });
  void Promise.allSettled(falls).then(() => room.replaceChildren());
}
