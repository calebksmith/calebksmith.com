import type { MetadataRoute } from "next";

import { site } from "@/lib/site";

/**
 * Crawl the portfolio, never the private parts: `/access/` carries the
 * personal links to the gated screenshots, and `/api/` has no business in an
 * index. The access route also answers `noindex` itself; a disallow here stops
 * a crawler before it ever fetches the page.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/access/", "/api/"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
