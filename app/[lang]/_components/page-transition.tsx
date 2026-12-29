import { ViewTransition, type ReactNode } from "react";

const BY_TYPE = {
  "nav-forward": "page-forward",
  "nav-back": "page-back",
  default: "page-forward",
};

/**
 * Wraps a page so it fades and rises in when it is navigated to, and fades
 * out when it is left. It sits in each page rather than the layout: layouts
 * persist across navigations, so their enter and exit never fire.
 *
 * Links say which way they go with `transitionTypes`: `nav-forward` (deeper
 * into the site) rises from below, `nav-back` (up to the map) settles from above. Anything untyped, like the browser's back button,
 * gets the forward motion. The header is held still while it runs, and under
 * reduced motion the content simply swaps. The CSS is in globals.css.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={BY_TYPE} exit={BY_TYPE} default="none">
      {children}
    </ViewTransition>
  );
}
