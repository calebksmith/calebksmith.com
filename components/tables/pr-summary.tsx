import { getMessages } from "@/lib/i18n/server";

/**
 * A PR summary in the shape the agent writes it, recreated with sample content.
 *
 * Real summaries name repositories, tickets, and teammates, so this one is
 * written from scratch. It's a definition list rather than a mock of GitHub:
 * the case study is about the order a reviewer reads in, and the same eight
 * headings in the same order is the whole idea. Nothing here can be pressed,
 * so nothing is styled like it can. The figure's frame is its surface, so
 * it draws no card of its own.
 */
export async function PrSummary() {
  const t = (await getMessages()).diagrams.prSummary;

  return (
    <div>
      <dl aria-label={t.label} className="space-y-3 text-sm">
        {t.sections.map((section) => (
          <div key={section.heading} className="gap-4 sm:flex">
            <dt className="shrink-0 font-semibold sm:w-32">
              {section.heading}
            </dt>
            <dd className="text-pretty text-muted-foreground">
              {section.body}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        {t.footer}
      </p>
    </div>
  );
}
