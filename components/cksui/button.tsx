import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "./lib/cn";

/**
 * Every variant pairs a surface with its foreground, so each one stays legible
 * in all three themes without a per-theme override.
 */
const button = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "rounded-md font-medium",
    // Press: a small scale-down while held, back on release. Transform is
    // named with the colors so both ease on the site curve.
    "transition-[color,background-color,border-color,box-shadow,transform] active:scale-97",
    // 44px minimum target, enforced here rather than remembered at call sites.
    "min-h-tap",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        // Every variant hovers by changing its background, never its opacity.
        // Opacity is not one of the properties `transition-colors` animates, so
        // the old `hover:opacity-90` snapped rather than faded — and it dimmed
        // the label along with the fill, giving up contrast at the one moment
        // someone is definitely looking. The label never changes shade on
        // hover either: a lighter label reads as disabled. Outline adds a
        // primary edge instead, and ghost a hairline: in light mode `raised` is
        // only a step from the page, too faint to carry hover by itself.
        primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
        secondary: "bg-accent text-accent-foreground hover:bg-accent-hover",
        outline:
          "border border-input bg-background text-foreground hover:border-primary hover:bg-raised",
        ghost:
          "text-foreground hover:bg-raised hover:ring-1 hover:ring-inset hover:ring-border",
      },
      size: {
        // Padding varies; the 44px floor above does not.
        sm: "px-3 text-xs",
        md: "px-4 text-sm",
        lg: "px-6 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof button> & {
    /** Render as the child element instead of a <button>, e.g. wrapping a Link. */
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      data-slot="button"
      className={cn(button({ variant, size }), className)}
      {...props}
    />
  );
}
