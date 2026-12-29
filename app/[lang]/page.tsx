import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { cn, SiteMenu } from "@/components/cksui";
import { HomeMap } from "@/components/map/home-map";
import styles from "@/components/map/map.module.css";
import { FEATURE_IDS, type FeatureId } from "@/components/map/places";
import { getCaseStudies } from "@/lib/content/work";
import { isLocale, localizePath } from "@/lib/i18n/config";
import { homeText, pageMetadata } from "@/lib/i18n/metadata";
import { messages } from "@/lib/i18n/messages";
import { site } from "@/lib/site";

import { ProfileJsonLd } from "./_components/profile-json-ld";

/**
 * Every page states its own canonical, hreflang, and preview rather than
 * inheriting them from the layout, where they would quietly claim every page
 * without its own was the homepage.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMetadata(lang, "/", homeText(lang)) : {};
}

/**
 * The homepage: who Caleb is, on a map of the work. It also carries the
 * profile's structured data, as the page that is about the person.
 */
export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = messages[lang];

  const caseStudies = getCaseStudies(lang);
  const study = (slug: string) => {
    const found = caseStudies.find((item) => item.slug === slug);
    if (!found) throw new Error(`The map points at a missing study: ${slug}`);
    return {
      name: found.name,
      line: found.descriptor,
      href: localizePath(lang, `/work/${slug}`),
    };
  };
  const studies = Object.fromEntries(
    FEATURE_IDS.map((id) => [id, study(id)]),
  ) as Record<FeatureId, ReturnType<typeof study>>;

  const links = (
    <>
      <Link
        href={localizePath(lang, "/about")}
        transitionTypes={["nav-forward"]}
      >
        {t.header.about}
      </Link>
      <a href={site.links.linkedin}>{t.chrome.contact}</a>
    </>
  );

  return (
    <>
      <ProfileJsonLd locale={lang} />
      <main id="main" tabIndex={-1}>
        <HomeMap
          copy={t.map}
          studies={studies}
          pipelineStudy={study("design-system")}
          studio={{ href: site.links.practice, opens: t.chrome.opensInNewTab }}
          home={localizePath(lang, "/")}
          menu={
            <div data-fixed="" className={cn(styles.glass, styles.bar)}>
              <div className={styles.links}>{links}</div>
              <SiteMenu
                labels={{
                  header: t.header,
                  theme: t.themeSwitcher,
                  motion: t.motionSwitch,
                }}
                styleGuideHref={localizePath(lang, "/style-guide")}
              >
                <div className={styles.menuLinks}>{links}</div>
              </SiteMenu>
            </div>
          }
        >
          <p className={styles.title}>{t.map.title}</p>
          <h1>{site.name}</h1>
          {t.map.intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </HomeMap>
      </main>
    </>
  );
}
