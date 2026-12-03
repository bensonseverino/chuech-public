import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router'
import ProjectHero from '../components/sections/ProjectHero'
import StoryPanels from '../components/sections/StoryPanels'
import ServiceTags from '../components/sections/ServiceTags'
import GalleryBlocks from '../components/sections/GalleryBlocks'
import CallBackCard from '../components/sections/CallBackCard'
import SimilarWork from '../components/sections/SimilarWork'
import Container from '../components/primitives/Container'
import { useProject } from '../content/live/hooks'
import { EVENTOTRON_FALLBACK } from '../content/fallback-project'
import { useCmsPreviewData } from '../cms/preview'
import Seo from '../seo/Seo'
import JsonLd from '../seo/JsonLd'
import { caseStudy } from '../seo/structured-data'
import { useScrollRefresh } from '../hooks/useScrollRefresh'
import NotFoundPage from './NotFoundPage'

/**
 * `/work/:slug` — one case study in the bagel-bar format (§1–§3):
 * full-bleed hero, stacked story panels with industry/year labels, gallery
 * blocks in the repeating layout rhythm, a pill row of sub-services/custom
 * tags, the testimonial, and More Works reusing the shared ProjectCard.
 *
 * Legacy projects (layout_version = 1) arrive already normalised into the same
 * v2 shape by the public API's single adapter (§2.3), so this page has no
 * branching: every project renders through the same components (hard rule 1).
 *
 * Statuses: a skeleton with the final layout's dimensions while loading; the
 * site's 404 page for unknown/draft slugs; a renamed slug redirects (replace)
 * to its new URL. With the API unreachable, `/work/eventotron` still renders
 * from the bundled fallback.
 */
export default function ProjectPage() {
  const { slug = '' } = useParams()
  const result = useProject(slug.toLowerCase())
  const navigate = useNavigate()

  // Renamed slug: the API hands back the current URL; follow it (§9.4).
  useEffect(() => {
    if (result.state === 'redirect') navigate(result.to, { replace: true })
  }, [result, navigate])

  // API unreachable: only the bundled Eventotron copy renders as a fallback.
  const fetched = result.state === 'ok' ? result.project : null
  const project =
    !fetched && slug.toLowerCase() === EVENTOTRON_FALLBACK.slug
      ? EVENTOTRON_FALLBACK
      : fetched

  // Re-measure ScrollTriggers when the payload replaces the skeleton.
  useScrollRefresh(project)

  // The admin editor's live preview (§7.3): when the page is embedded with
  // ?cms-preview=1, its unsaved payload replaces the fetched one.
  const shown = useCmsPreviewData(project)

  if (result.state === 'redirect') return null
  if (result.state === 'loading' && !shown) return <ProjectSkeleton />
  if (!shown) return <NotFoundPage />

  const hasGallery = (shown.galleryBlocks?.length ?? 0) > 0
  const hasTags = (shown.customTags?.length ?? 0) > 0 || Object.keys(shown.services?.subServices ?? {}).length > 0

  return (
    <article>
      <Seo
        path={`/work/${slug}`}
        title={shown.seo.title}
        description={shown.seo.description}
        image={shown.seo.ogImage?.url}
        type="article"
      />
      <JsonLd
        data={caseStudy({
          path: `/work/${slug}`,
          title: shown.title,
          description: shown.seo.description,
          image: shown.seo.ogImage?.url,
          publishedAt: shown.publishedAt,
          categories: (shown.categories ?? []).map((category) => category.label),
          services: shown.services?.selected ?? [],
          year: shown.year ?? undefined,
        })}
      />

      {/* 1 — Hero (includes the BackPill and the title/pill/description stack) */}
      <ProjectHero title={shown.title} categories={shown.categories} hero={shown.hero} />

      {/* 2 — Story panels (industry on panel 1, year on panel 2) */}
      <StoryPanels
        sections={shown.sections ?? []}
        industry={shown.industry ?? ''}
        year={shown.year ?? null}
      />

      {/* 3 — Gallery blocks in the shared layout rhythm */}
      {hasGallery ? <GalleryBlocks blocks={shown.galleryBlocks} /> : null}

      {/* 4 — Pill row: chosen sub-services + free-text tags */}
      {hasTags ? (
        <ServiceTags services={shown.services ?? { selected: [], subServices: {} }} customTags={shown.customTags ?? []} />
      ) : null}

      {/* 5 — Testimonial */}
      <CallBackCard
        testimonial={shown.testimonial}
        context={{ projectSlug: shown.slug, projectTitle: shown.title }}
      />

      {/* 6 — More Works (reuses the shared ProjectCard via the carousel) */}
      {shown.related.length > 0 ? <SimilarWork projects={shown.related} /> : null}
    </article>
  )
}

/**
 * The loading skeleton: same blocks as the real layout — hero card, story
 * panel lines, gallery grid — so nothing jumps when the payload lands.
 */
function ProjectSkeleton() {
  return (
    <article aria-busy="true" aria-label="Loading project">
      <section className="pt-[15px] md:pt-[25px]">
        <Container>
          <div className="aspect-[4/5] animate-pulse rounded-[30px] bg-fog sm:aspect-[16/10] md:aspect-[16/9] md:rounded-[50px]" />
        </Container>
      </section>
      <section className="py-[50px] md:py-[62px] lg:py-[80px]">
        <Container>
          <div className="grid gap-[25px] md:grid-cols-2 md:gap-[30px]">
            <div className="h-[16px] w-1/3 rounded-pill bg-fog" />
            <div className="flex flex-col gap-[16px]">
              <div className="h-[33px] w-2/3 rounded-pill bg-fog" />
              <div className="h-[16px] w-full rounded-pill bg-fog" />
              <div className="h-[16px] w-4/5 rounded-pill bg-fog" />
            </div>
          </div>
        </Container>
      </section>
      <section className="pb-[50px] md:pb-[62px] lg:pb-[80px]">
        <Container>
          <ul className="grid grid-cols-1 gap-[25px] md:grid-cols-3 md:gap-[30px]">
            {[0, 1, 2].map((index) => (
              <li key={index} className="aspect-[16/9] animate-pulse rounded-card-lg bg-fog" />
            ))}
          </ul>
        </Container>
      </section>
    </article>
  )
}