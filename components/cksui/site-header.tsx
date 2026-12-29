"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { localizePath, splitLocale, type Locale } from "@/lib/i18n/config";

import { cn } from "./lib/cn";
import { SiteMenu, type SiteMenuLabels } from "./site-menu";

/** A case study as the header needs it. */
export type WorkItem = { slug: string; name: string };

const LINK =
  "flex min-h-tap items-center rounded-lg px-3 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * The bar on every page but the homepage. The map it came from is a small
 * picture on the left, and the way back. The case studies are outlined
 * buttons in the middle, and the page you're on is filled in. About, LinkedIn
 * and the menu sit where they do on the homepage. On a phone, everything but
 * the map and About moves into the menu.
 */
export function SiteHeader({
  locale,
  work,
  labels,
  linkedin,
  thumbs,
}: {
  locale: Locale;
  work: WorkItem[];
  labels: SiteMenuLabels & { contact: string };
  linkedin: string;
  /**
   * The map's picture, for each case study with its own spot marked, and
   * under `default` with none.
   */
  thumbs: Record<string, ReactNode>;
}) {
  const { path } = splitLocale(usePathname() ?? "/");
  const slug = path.match(/^\/work\/([^/]+)/)?.[1] ?? "";
  // Back to the part of the map this page belongs to.
  const area = { "design-system": "#pipeline" }[slug] ?? (slug && "#features");
  const onAbout = path === "/about";
  const links = work.map((item) => ({
    href: localizePath(locale, `/work/${item.slug}`),
    label: item.name,
    current: item.slug === slug,
  }));

  return (
    <header
      data-slot="site-header"
      className="sticky top-0 z-40 border-b border-border bg-background font-sans text-foreground"
      // Held still during page transitions; see globals.css.
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="flex h-header w-full items-center gap-2 px-3 sm:gap-4 sm:px-6">
        <Link
          href={`${localizePath(locale, "/")}${area}`}
          transitionTypes={["nav-back"]}
          aria-label={labels.header.home}
          className="group -ml-1 flex min-h-tap shrink-0 items-center gap-3 rounded-control p-1 pr-3 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
        >
          <span className="relative block h-12 w-[5.125rem] rounded-lg ring-1 ring-border transition-shadow group-hover:ring-2 group-hover:ring-foreground">
            {thumbs[slug] ?? thumbs.default}
          </span>
          {labels.header.map}
        </Link>

        <nav
          aria-label={labels.header.workMenu}
          className="ml-auto hidden lg:block"
        >
          <ul className="flex gap-2">
            {links.map(({ href, label, current }) => (
              <li key={href}>
                <Link
                  href={href}
                  transitionTypes={["nav-forward"]}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex min-h-tap items-center rounded-control border-control px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    current
                      ? "ck-study-progress border-input bg-accent font-semibold text-accent-foreground"
                      : "border-input text-muted-foreground hover:border-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center text-sm font-medium max-lg:ml-auto">
          <Link
            href={localizePath(locale, "/about")}
            transitionTypes={["nav-forward"]}
            aria-current={onAbout ? "page" : undefined}
            className={cn(
              LINK,
              onAbout
                ? "text-foreground underline decoration-primary decoration-2 underline-offset-8"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {labels.header.about}
          </Link>
          <a
            href={linkedin}
            className={cn(
              LINK,
              "text-muted-foreground hover:text-foreground max-lg:hidden",
            )}
          >
            {labels.contact}
          </a>
          <SiteMenu
            labels={labels}
            styleGuideHref={localizePath(locale, "/style-guide")}
            className="rounded-lg text-muted-foreground hover:bg-raised hover:text-foreground"
          >
            <nav aria-label={labels.header.workMenu}>
              <ul>
                {links.map(({ href, label, current }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      transitionTypes={["nav-forward"]}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "flex min-h-tap items-center text-base",
                        current && "font-semibold text-primary",
                      )}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
                <li>
                  <a
                    href={linkedin}
                    className="flex min-h-tap items-center text-base"
                  >
                    {labels.contact}
                  </a>
                </li>
              </ul>
            </nav>
          </SiteMenu>
        </div>
      </div>
    </header>
  );
}
