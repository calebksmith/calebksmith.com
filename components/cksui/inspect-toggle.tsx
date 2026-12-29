"use client";

import { useEffect } from "react";

import { INSPECT_ATTRIBUTE } from "@/lib/theme";

import { Button } from "./button";
import { Icon } from "./icon";
import { useHtmlAttribute } from "./lib/use-html-attribute";

/**
 * Turns the inspector on and off for the page it sits on. Leaving that page
 * turns it off, since the button to do so stays behind.
 *
 * It is `aria-pressed`, because it changes how the page behaves rather than
 * submitting anything.
 */
export function InspectToggle({ label }: { label: string }) {
  const pressed =
    useHtmlAttribute<"on" | "off">(INSPECT_ATTRIBUTE, "off") === "on";

  useEffect(
    () => () => document.documentElement.removeAttribute(INSPECT_ATTRIBUTE),
    [],
  );

  return (
    <Button
      variant="outline"
      data-slot="inspect-toggle"
      aria-pressed={pressed}
      onClick={() => slide(() => toggle(!pressed))}
      className="aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
    >
      <Icon name="crosshair" />
      {label}
    </Button>
  );
}

function toggle(on: boolean) {
  const root = document.documentElement;
  if (on) root.setAttribute(INSPECT_ATTRIBUTE, "on");
  else root.removeAttribute(INSPECT_ATTRIBUTE);
}

/**
 * A view transition, so the panel slides in while the page narrows beside it,
 * without laying the page out again on every frame. The attribute reaches
 * React through a MutationObserver, which renders before the next task, so the
 * snapshot waits one task. Without view transitions the panel simply appears.
 */
function slide(change: () => void) {
  if (!document.startViewTransition) {
    change();
    return;
  }
  document.startViewTransition({
    update: () => {
      change();
      return new Promise((resolve) => setTimeout(resolve));
    },
    types: ["inspector"],
  });
}
