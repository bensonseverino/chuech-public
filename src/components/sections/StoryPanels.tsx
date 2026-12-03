import Container from '@/components/primitives/Container'
import SectionHeading, { TITLE_ROLE } from '@/components/primitives/SectionHeading'
import IntroHtml from '@/content/live/intro-html'
import type { StorySectionData } from '@/cms/projects'

type StoryPanelsProps = {
  sections: StorySectionData[]
  industry: string
  year: number | null
}

/**
 * The stacked two-column story panels (bagel-bar spec §2.1):
 * - Left column: a small label (industry on panel 1, year on panel 2)
 * - Right column: the panel heading + sanitised HTML body
 * - Empty-section rule: sections with no body are skipped entirely.
 */
export default function StoryPanels({ sections, industry, year }: StoryPanelsProps) {
  const visible = sections.filter((section) => section.body.trim().length > 0)
  if (visible.length === 0) return null

  return (
    <>
      {visible.map((section, index) => (
        <section
          key={section.id}
          aria-label={section.heading}
          className="py-[50px] md:py-[62px] lg:py-[80px]"
        >
          <Container>
            <div className="grid gap-[25px] md:grid-cols-2 md:items-start md:gap-[30px] lg:gap-[calc(var(--u)*5)]">
              {/* Left label */}
              <div className="min-w-0">
                {index === 0 && industry && (
                  <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-mint">
                    {industry}
                  </p>
                )}
                {index === 1 && year && (
                  <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-mint">
                    Project year — {year}
                  </p>
                )}
              </div>

              {/* Right content */}
              <div className="min-w-0">
                <SectionHeading variant="dot" className={`${TITLE_ROLE} text-obsidian`}>
                  {section.heading}
                </SectionHeading>
                <div className="mt-[25px] max-w-[880px] text-[clamp(17px,14px+0.6vw,21px)] leading-[1.5] text-obsidian">
                  <IntroHtml html={section.body} />
                </div>
              </div>
            </div>
          </Container>
        </section>
      ))}
    </>
  )
}