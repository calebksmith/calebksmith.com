import { getCaseStudies } from "@/lib/content/work";
import { getLocale, getMessages } from "@/lib/i18n/server";

import { CaseStudyCard } from "./case-study-card";
import { Reveal } from "./reveal";

/**
 * The work at Vimocity, as cards.
 *
 * The section opens by saying what Vimocity is and what the team is working
 * toward, so the reader has context before the cards. The cards arrive in the
 * hand-picked order set by each study's `order`: the first is the lead, at
 * full width with more to read, and the rest follow as compact cards. Which
 * study leads is a frontmatter edit (`order: 1`), never a component change.
 */
export async function WorkList() {
  const locale = await getLocale();
  const t = (await getMessages()).home.work;
  const [lead, ...rest] = getCaseStudies(locale);

  return (
    <>
      {/* The section's heading: the work section is labelled by it, and the
          cards under it are h3s. */}
      <h2
        id="work-heading"
        className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground"
      >
        {t.heading}
      </h2>
      <p className="mt-3 max-w-measure-wide text-pretty text-muted-foreground">
        {t.intro}
      </p>

      {lead ? (
        <Reveal index={0} className="mt-8">
          <CaseStudyCard {...lead} size="lead" />
        </Reveal>
      ) : null}

      {/* Three across on a wide screen, two on a tablet: compact cards carry
          a medal, a name, a descriptor and one chip, which holds at a third of
          the container now that the descriptor is set in Inter Tight. */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((study, index) => (
          <Reveal key={study.slug} index={index + 1}>
            <CaseStudyCard {...study} />
          </Reveal>
        ))}
      </div>
    </>
  );
}
