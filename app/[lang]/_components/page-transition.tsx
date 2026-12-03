import { ViewTransition, type ReactNode } from "react";

/**
 * Wraps a page so it fades and rises in when it is navigated to, and fades
 * out when it is left. It sits in each page rather than the layout: layouts
 * persist across navigations, so their enter and exit never fire.
 *
 * Links say which way they go with `transitionTypes`: `nav-forward` (deeper:
 * a case study, a page) rises from below, `nav-back` (up: the home crumb, the
 * logo) settles from above. Anything untyped, like the browser's back button,
 * gets the forward motion. The header is held still while it runs, and under
 * reduced motion the content simply swaps. The CSS is in globals.css.
 */
export function PageTransition({
  children,
  enter = "page-forward",
}: {
  children: ReactNode;
  /**
   * The class for an untyped entrance. The case study page passes its
   * skeleton hand-off (`reveal-in`), since an untyped entrance there is
   * usually the content arriving after its loading state.
   */
  enter?: string;
}) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "page-forward",
        "nav-back": "page-back",
        default: enter,
      }}
      exit={{
        "nav-forward": "page-forward",
        "nav-back": "page-back",
        default: "page-forward",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
