import type { ComponentProps, ReactNode } from "react";

import { cn } from "./lib/cn";

/**
 * An image or diagram, framed and captioned.
 *
 * One place to make the decisions every figure would otherwise make for itself.
 * The label style drifted into ten spellings before `Eyebrow` existed; images
 * are the same risk with more ways to go wrong, because a figure that forgets
 * to reserve its space costs layout stability rather than just consistency.
 *
 * Two widths and no others, because the layout supports two: `inline` sits in
 * the prose column, `breakout` spans the content width. A third would be a
 * number someone picked.
 *
 * `ratio` is required for an image. Cumulative Layout Shift on this site is 0,
 * and the usual way to lose that is an image that has no height until it loads
 * and then shoves the paragraph under it down the page. A diagram leaves it
 * out: it's inline SVG, so it has its height from the first paint, and it
 * sizes itself (see `components/diagrams/diagram.tsx`) so its type matches the
 * page's instead of growing with the frame.
 *
 * The caption always matches the frame's width: a caption that stops short of
 * the drawing it describes, or runs past it, reads as if it belonged to
 * something else.
 */
export function Figure({
  children,
  caption,
  width = "inline",
  ratio,
  controls,
  className,
  ...props
}: Omit<ComponentProps<"figure">, "children"> & {
  children: ReactNode;
  /** Shown beneath, and tied to the figure rather than floating after it. */
  caption: string;
  width?: "inline" | "breakout";
  /**
   * CSS aspect-ratio, e.g. "16/7". Reserves the space before anything loads.
   * Leave it out only for content that has its size on first paint.
   */
  ratio?: string;
  /** Over the frame's top-right corner: anything that acts on the figure. */
  controls?: ReactNode;
}) {
  return (
    <figure
      data-slot="figure"
      className={cn(
        "relative mt-8",
        width === "breakout" ? "max-w-none" : "max-w-measure-wide",
        className,
      )}
      {...props}
    >
      {/* Controls straddle the frame's top edge at the right on a wide screen,
          so they overlap the figure without covering what's in it; on a
          narrow one they sit above it. */}
      {controls ? (
        <div className="mb-3 flex justify-end sm:absolute sm:-top-6 sm:right-4 sm:z-10 sm:mb-0">
          {controls}
        </div>
      ) : null}
      {/* A diagram's frame hugs the drawing, so this hugs the frame: that's
          the width the caption takes. Capped at the figure, so a wide table
          scrolls inside its frame instead of widening the page. */}
      <div className={cn(!ratio && "w-fit max-w-full")}>
        <div
          style={ratio ? { aspectRatio: ratio } : undefined}
          className={cn(
            "overflow-hidden rounded-lg border border-border bg-card",
            !ratio && "w-fit max-w-full p-4 sm:p-6",
          )}
        >
          {children}
        </div>

        {/* The caption is exactly as wide as what it describes. At zero width
          it adds nothing to the figure's own size, so a long caption can't
          stretch a frame that hugs its drawing; min-w-full then fills it to
          the frame's edge, never narrower and never wider. */}
        <figcaption className="mt-3 w-0 min-w-full text-sm text-pretty text-muted-foreground">
          {caption}
        </figcaption>
      </div>
    </figure>
  );
}
