"use client";

import { useEffect, useState } from "react";

/**
 * The value of each token on the running page, kept in step with the theme.
 *
 * Read off <html> rather than imported from a palette module: a style guide
 * that keeps its own copy of the values is documentation that can lie. Empty
 * until the page is live, so callers draw a dash first.
 *
 * `names` must be a constant of the module that calls this: a new array on
 * every render would start the effect again each time.
 */
export function useLiveTokens(
  names: readonly string[],
): Readonly<Record<string, string>> {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    function read() {
      const styles = getComputedStyle(document.documentElement);
      setValues(
        Object.fromEntries(
          names.map((name) => [
            name,
            styles.getPropertyValue(`--ck-${name}`).trim(),
          ]),
        ),
      );
    }

    read();

    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-mode"],
    });

    // The device's own setting changes no attribute, so it is watched too.
    const device = window.matchMedia("(prefers-color-scheme: dark)");
    device.addEventListener("change", read);

    return () => {
      observer.disconnect();
      device.removeEventListener("change", read);
    };
  }, [names]);

  return values;
}
