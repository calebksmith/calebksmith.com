import type { NextConfig } from "next";

import { DEFAULT_LOCALE, LOCALES } from "./lib/i18n/config";

/**
 * Paths the default-locale rewrite must leave alone: other locales' prefixes
 * (and the default's own, so `/en/...` still resolves), the access links, the
 * API, and Next's internals. Static files and metadata
 * routes with an extension never reach an `afterFiles` rewrite.
 */
const UNLOCALIZED = [...LOCALES, "access", "api", "_next"];
const unlocalized = UNLOCALIZED.map((segment) => `${segment}(?:/|$)`).join("|");

const nextConfig: NextConfig = {
  /**
   * English at the bare paths it has always had.
   *
   * Every public route lives under `app/[lang]`, so `/work/login` is served by
   * `/en/work/login`. A rewrite rather than a redirect: the address bar keeps
   * the URL people already have, and no link already in the wild breaks.
   * `afterFiles`, so it runs after static routes and files are
   * matched but before dynamic routes would take `/work` as a locale.
   *
   * Config rather than a `proxy.ts`: this is a fixed mapping known at build
   * time, and needs no code running on each request. See ADR 0006.
   */
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/", destination: `/${DEFAULT_LOCALE}` },
        {
          source: `/:path((?!${unlocalized}).+)`,
          destination: `/${DEFAULT_LOCALE}/:path`,
        },
      ],
      fallback: [],
    };
  },

  async redirects() {
    return [
      {
        // /themes was folded into the style guide, which documents the same
        // tokens plus type and components. Permanent, so anything that linked
        // to the old URL follows once and updates.
        source: "/themes",
        destination: "/style-guide",
        permanent: true,
      },
      // Thirteen case studies became three. The old URLs are in applications
      // already sent, so each lands on the study that covers it now.
      // Permanent: the mapping is decided, so anything that linked to an old
      // URL follows once and updates.
      ...Object.entries({
        challenges: "daily-movement",
        "challenge-admin": "daily-movement",
        "daily-5-progress": "daily-movement",
        "v-minder": "daily-movement",
        playlists: "content-sharing",
        "content-library": "content-sharing",
        guardrails: "design-system",
        vimui: "design-system",
        "review-loop": "design-system",
        "pr-workflow": "design-system",
        "platform-rebuild": "design-system",
        login: "design-system",
        "review-desk": "design-system",
      }).map(([from, to]) => ({
        source: `/work/${from}`,
        destination: `/work/${to}`,
        permanent: true,
      })),
      // The résumé and the colophon are both part of About now. Their URLs are
      // on the old site and in applications, so they keep working.
      { source: "/resume", destination: "/about", permanent: true },
      { source: "/experience", destination: "/about", permanent: true },
      { source: "/colophon", destination: "/about#site", permanent: true },
    ];
  },
};

export default nextConfig;
