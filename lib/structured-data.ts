import { getResume } from "@/lib/content/resume";
import type { Locale } from "@/lib/i18n/config";
import { site } from "@/lib/site";

/**
 * The homepage as schema.org data: a profile page about one person.
 *
 * "Caleb Smith" is a common name, and a search engine has nothing on the page
 * itself saying which one this is. This ties the site to a designer in
 * Seattle and to the LinkedIn and GitHub profiles that are the same person.
 *
 * Every value is read from the résumé or `lib/site.ts`, the records the pages
 * render, so the data can't say something the site doesn't.
 */
export function profilePage(locale: Locale) {
  const resume = getResume(locale);
  const [city, region] = resume.location.split(", ");
  const current = resume.experience[0];

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: site.url,
    mainEntity: {
      "@type": "Person",
      name: site.name,
      jobTitle: resume.title,
      url: site.url,
      ...(current && {
        worksFor: { "@type": "Organization", name: current.org },
      }),
      address: {
        "@type": "PostalAddress",
        addressLocality: city,
        addressRegion: region,
        addressCountry: "US",
      },
      knowsAbout: resume.skills.find((group) => group.label === "Design")
        ?.items,
      sameAs: [site.links.linkedin, site.links.github],
    },
  };
}

/**
 * JSON for a `<script type="application/ld+json">`. `<` is escaped so no
 * string in the data can close the script tag early.
 */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
