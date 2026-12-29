import { SiteHeader } from "@/components/cksui";
import { MapThumb } from "@/components/map/map-thumb";
import { STUDY_SPOTS } from "@/components/map/places";
import { getCaseStudies } from "@/lib/content/work";
import type { Locale } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";
import { site } from "@/lib/site";

/**
 * The site header with its content. Case study names are read here, on the
 * server, and handed over as plain data: the header is a client component,
 * since it needs the current path, and the content layer reads files.
 */
export function PageHeader({ locale }: { locale: Locale }) {
  const t = messages[locale];
  return (
    <SiteHeader
      locale={locale}
      work={getCaseStudies(locale).map(({ slug, name }) => ({ slug, name }))}
      labels={{
        header: t.header,
        theme: t.themeSwitcher,
        motion: t.motionSwitch,
        contact: t.chrome.contact,
      }}
      linkedin={site.links.linkedin}
      thumbs={{
        default: <MapThumb />,
        ...Object.fromEntries(
          Object.entries(STUDY_SPOTS).map(([slug, spot]) => [
            slug,
            <MapThumb key={slug} spot={spot} />,
          ]),
        ),
      }}
    />
  );
}
