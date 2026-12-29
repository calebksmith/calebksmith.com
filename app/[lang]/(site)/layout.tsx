import { notFound } from "next/navigation";

import { Inspector, SiteFooter } from "@/components/cksui";
import { isLocale } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";
import { site } from "@/lib/site";

import { PageHeader } from "../_components/page-header";

/** The footer's two links: contact, and the public source. Tap-sized. */
const FOOTER_LINK =
  "inline-flex min-h-tap items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The pages that scroll: About, the style guide, and the 404. */
export default async function SiteLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = messages[lang];

  return (
    /* A row at every size: the inspector is a sibling column, so opening it
       narrows the page rather than covering it, and everything, its own
       toggle included, stays reachable. */
    <div className="flex min-h-full flex-1 flex-row">
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader locale={lang} />
        {children}
        {/* No year: a notice needs a holder, not a date, and a date is a
            thing to remember to change. */}
        <SiteFooter>
          © {site.name} · {t.chrome.footer} ·{" "}
          <a href={site.links.linkedin} className={FOOTER_LINK}>
            <span className="ck-link-rest">{t.chrome.contact}</span>
          </a>{" "}
          ·{" "}
          <a href={site.links.source} className={FOOTER_LINK}>
            <span className="ck-link-rest">{t.chrome.source}</span>
          </a>
        </SiteFooter>
      </div>
      <Inspector labels={t.inspector} />
    </div>
  );
}
