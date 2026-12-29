"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type MouseEvent, type ReactNode } from "react";

import type { Messages } from "@/lib/i18n/messages";

import { Icon } from "./icon";
import { cn } from "./lib/cn";
import { usePopoverOpen } from "./lib/use-popover-open";
import { MotionSwitch } from "./motion-switch";
import { ThemeSwitcher } from "./theme-switcher";

const PANEL = "ck-settings";

function close() {
  const panel = document.getElementById(PANEL);
  if (panel?.matches(":popover-open")) panel.hidePopover();
}

/**
 * Following a link in this tab is done with the panel, even when it leads to
 * the page you're on. A modified click opens the page somewhere else, so the
 * panel stays.
 */
function closeOnFollow(event: MouseEvent) {
  const modified =
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (!modified && (event.target as Element).closest("a")) close();
}

/** Every visible string, passed in, since this is a library component. */
export type SiteMenuLabels = {
  header: Messages["header"];
  theme: Messages["themeSwitcher"];
  motion: Messages["motionSwitch"];
};

/**
 * The site's one menu: appearance, reduced motion, and on a phone, whatever
 * links the bar around it has no room for. The panel is a native popover, so
 * Escape, a click outside, and stacking come from the platform.
 */
export function SiteMenu({
  labels,
  styleGuideHref,
  className,
  children,
}: {
  labels: SiteMenuLabels;
  styleGuideHref: string;
  /** For the button, which takes the look of the bar it sits in. */
  className?: string;
  /** Links shown above the settings, on a phone. */
  children?: ReactNode;
}) {
  const open = usePopoverOpen(PANEL);
  const pathname = usePathname();

  // However the page changed, the menu belongs to the one that was left.
  useEffect(() => close, [pathname]);

  return (
    <>
      <button
        type="button"
        popoverTarget={PANEL}
        data-slot="site-menu"
        data-state={open ? "open" : "closed"}
        aria-label={labels.header.menu}
        className={cn(
          "inline-flex size-tap shrink-0 items-center justify-center transition-[color,background-color]",
          className,
        )}
      >
        <Icon name="sliders" className="size-5" />
      </button>

      {/* The handler only closes the panel after a link in it is followed; the
          links are what anyone clicks or presses. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        id={PANEL}
        popover="auto"
        data-slot="settings-panel"
        aria-label={labels.header.menu}
        onClick={closeOnFollow}
        className="w-[min(20rem,calc(100vw-1.5rem))] rounded-control border border-input bg-raised p-5 text-raised-foreground shadow-lg"
      >
        {children ? (
          <div className="mb-4 border-b border-border pb-3 lg:hidden">
            {children}
          </div>
        ) : null}
        <h2 className="mb-3 font-sans text-sm font-semibold">
          {labels.header.appearance}
        </h2>
        <ThemeSwitcher labels={labels.theme} />
        <MotionSwitch labels={labels.motion} className="mt-4" />
        <p className="mt-4 border-t border-border pt-2 font-sans text-sm text-muted-foreground">
          <Link
            href={styleGuideHref}
            className="inline-flex min-h-tap items-center gap-1.5 rounded-sm transition-colors hover:text-foreground"
          >
            <span className="ck-link-rest">{labels.header.styleGuideLink}</span>
          </Link>
        </p>
      </div>
    </>
  );
}
