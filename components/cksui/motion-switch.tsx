"use client";

import {
  MOTION_ATTRIBUTE,
  MOTION_COOKIE,
  THEME_COOKIE_MAX_AGE,
} from "@/lib/theme";

import type { Messages } from "@/lib/i18n/messages";

import { cn } from "./lib/cn";
import { useHtmlAttribute } from "./lib/use-html-attribute";
import { useDeviceReducedMotion } from "./lib/use-reduced-motion";

export type MotionSwitchLabels = Messages["motionSwitch"];

/**
 * "Reduce motion": the site's own switch for the same stillness the device
 * setting asks for. It sets `data-motion="reduce"` on <html> and a cookie, and
 * the stylesheet treats the attribute exactly like the media query.
 *
 * A native checkbox with `role="switch"`, so it is announced as on or off and
 * toggles with Space. When the device already asks for reduced motion the
 * switch shows on and is disabled, with a line saying why: the site can add
 * stillness, never take it away.
 */
export function MotionSwitch({
  labels,
  className,
}: {
  labels: MotionSwitchLabels;
  className?: string;
}) {
  const chosen =
    useHtmlAttribute<"full" | "reduce">(MOTION_ATTRIBUTE, "full") === "reduce";
  const device = useDeviceReducedMotion();
  const on = chosen || device;

  function toggle(next: boolean) {
    const root = document.documentElement;
    if (next) root.setAttribute(MOTION_ATTRIBUTE, "reduce");
    else root.removeAttribute(MOTION_ATTRIBUTE);
    document.cookie = `${MOTION_COOKIE}=${next ? "reduce" : "full"}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
  }

  return (
    <div data-slot="motion-switch" className={className}>
      <label
        className={cn(
          "group relative flex min-h-tap items-center justify-between gap-4 text-sm",
          device ? "cursor-not-allowed" : "cursor-pointer",
        )}
      >
        {labels.label}
        <input
          type="checkbox"
          role="switch"
          checked={on}
          disabled={device}
          aria-describedby={device ? "ck-motion-device" : undefined}
          onChange={(event) => toggle(event.target.checked)}
          className="peer absolute inset-0 h-full w-full cursor-[inherit] opacity-0"
        />
        <span
          aria-hidden="true"
          className={cn(
            "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border px-0.5 transition-[background-color,border-color]",
            "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
            on ? "border-primary bg-primary" : "border-input bg-background",
            device && "opacity-60",
          )}
        >
          <span
            className={cn(
              "size-4 rounded-full transition-[translate] duration-(--ck-duration-fast) ease-(--ck-ease-move)",
              on ? "translate-x-4 bg-primary-foreground" : "bg-input",
            )}
          />
        </span>
      </label>
      {device ? (
        <p id="ck-motion-device" className="text-xs text-muted-foreground">
          {labels.device}
        </p>
      ) : null}
    </div>
  );
}
