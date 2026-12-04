/*
 * Page-content hooks. Each one starts from the local fallback (so the first
 * paint never waits on the network) and replaces it with the published CMS
 * payload when the request succeeds. A failed request simply leaves the
 * fallback in place.
 */
import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import { fetchEnvelope } from '../../cms/content'
import {
  fetchAllProjects,
  fetchProjectCategories,
  fetchProjectPreview,
  fetchProjects,
  prefetchProject,
  type DetailResult,
  type ProjectCardData,
  type ProjectCategory,
  type ProjectDetailData,
} from '../../cms/projects'
import {
  cardsFromCms,
  HOME_FALLBACK,
  homeFromCms,
  SERVICE_FALLBACKS,
  servicePageFromCms,
  servicesFromCms,
  SERVICES_FALLBACK,
  siteFromCms,
  SITE_FALLBACK,
  workFromCms,
  WORK_FALLBACK,
  type HomePayload,
  type ServicePagePayload,
  type ServicesPayload,
  type SitePayload,
  type WorkPayload,
} from './map'
import type { CmsProject } from './map'
import type {
  HomeView,
  ServicePageData,
  ServicePageView,
  ServicesPageView,
  SiteContent,
  WorkPageView,
} from './types'

export function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(SITE_FALLBACK)

  useEffect(() => {
    let active = true
    void fetchEnvelope<SitePayload>('/site').then((envelope) => {
      if (active && envelope) setContent(siteFromCms(envelope.data))
    })
    return () => {
      active = false
    }
  }, [])

  return content
}

/** The page shell content RootLayout provides to every route. */
export function useSiteChrome(): SiteContent {
  return useOutletContext<SiteContent>()
}

/**
 * Only published CMS works may appear in "Our latest work". The bundled
 * fallback copy (hero, intro, services, testimonials) still renders while the
 * API is unreachable, but its `PROJECTS` are NOT work — showing them would put
 * un-published case studies back on the site. The panel starts empty and fills
 * from `/api/public/projects` only.
 */
const HOME_NO_WORKS: HomeView = {
  ...HOME_FALLBACK,
  projects: [],
  latestWork: { ...HOME_FALLBACK.latestWork, featured: [] },
}

export function useHomeContent(): HomeView {
  const [view, setView] = useState<HomeView>(HOME_NO_WORKS)

  useEffect(() => {
    let active = true
    void Promise.all([
      fetchEnvelope<HomePayload>('/home'),
      // Request EVERY published project, not just `featured=1`. A project the
      // owner publishes is work done and must appear as work on the site even
      // if nobody has flagged it as featured yet; the home document only
      // decides the order/column, never which published work is allowed.
      fetchProjects({ limit: 12 }),
    ]).then(([home, cards]) => {
      if (!active) return

      // CMS copy when published, bundled copy otherwise — but never bundled
      // works. The two fields below are always overwritten from the API.
      const base = home?.data ? homeFromCms(home.data) : HOME_NO_WORKS
      const published = cards?.projects ?? []

      if (published.length === 0) {
        setView({
          ...base,
          projects: [],
          latestWork: { ...base.latestWork, featured: [] },
        })
        return
      }

      const cmsProjects = cardsFromCms(published)
      const bySlug = new Set(cmsProjects.map((project) => project.slug))

      // Show the uploaded/featured projects first, in the owner's order.
      // Where there are not enough of them, fill the remaining slots with the
      // other published works the CMS returned — never bundled fallback rows.
      const chosen = base.latestWork.featured
        .map((entry) => entry.slug)
        .filter((slug) => bySlug.has(slug))
        .slice(0, 4)
      for (const project of cmsProjects) {
        if (chosen.length >= 4) break
        if (!chosen.includes(project.slug)) chosen.push(project.slug)
      }

      // Exactly two cards lead with the right column (the two shown on
      // mobile) and the next two sit in the left column at md+ — regardless
      // of the column values the home document happened to store.
      const columns = ['right', 'right', 'left', 'left'] as const
      const featured = chosen.map((slug, index) => ({ slug, column: columns[index] }))

      setView({
        ...base,
        latestWork: { ...base.latestWork, featured },
        projects: cmsProjects,
      })
    })
    return () => {
      active = false
    }
  }, [])

  return view
}

/** Published CMS works only on `/services` too — no bundled `LOCAL_PROJECTS`. */
const SERVICES_NO_WORKS: ServicesPageView = {
  ...SERVICES_FALLBACK,
  projects: [],
  latestWork: { ...SERVICES_FALLBACK.latestWork, featured: [] },
}

export function useServicesContent(): ServicesPageView {
  const [view, setView] = useState<ServicesPageView>(SERVICES_NO_WORKS)

  useEffect(() => {
    let active = true
    void Promise.all([
      fetchEnvelope<ServicesPayload>('/services-page'),
      fetchAllProjects(),
    ]).then(([envelope, published]) => {
      if (!active || !envelope) return
      // Pass `[]` (not undefined) so servicesFromCms maps the published cards
      // instead of falling back to the bundled project list.
      const next = servicesFromCms(envelope.data, published ?? [])
      setView({
        ...next,
        projects: published && published.length > 0 ? next.projects : [],
        latestWork: { ...next.latestWork, featured: published && published.length > 0 ? next.latestWork.featured : [] },
      })
    })
    return () => {
      active = false
    }
  }, [])

  return view
}

/**
 * The Work listing (cms-projects-spec.md §9.5): the `_work` index (hero, page
 * size) still comes from `/work-page`, but the grid is driven by the published
 * `projects` table via `/api/public/projects`. When that endpoint fails or is
 * unreachable, the legacy payload's projects (and the bundled fallback) stay in
 * place, so the page never blanks.
 */
export function useWorkContent(): WorkPageView {
  const [view, setView] = useState<WorkPageView>(WORK_FALLBACK)

  useEffect(() => {
    let active = true
    void Promise.all([
      fetchEnvelope<WorkPayload>('/work-page'),
      // Follow the API cursor so EVERY published project is on the page, not
      // just the first page of results.
      fetchAllProjects(),
    ]).then(([work, cards]) => {
      if (!active) return

      let next = work?.data ? workFromCms(work.data) : WORK_FALLBACK
      if (cards !== null) next = { ...next, projects: cardsFromCms(cards) }
      setView(next)
    })
    return () => {
      active = false
    }
  }, [])

  return view
}

/** Stable local data per slug, built once. */
const FALLBACK_PAGES = new Map<string, ServicePageData>()

function fallbackData(slug: string, fallback: ServicePageView): ServicePageData {
  const cached = FALLBACK_PAGES.get(slug)
  if (cached) return cached

  // `[]` not `undefined`: servicePageFromCms would otherwise fall back to the
  // bundled LOCAL_PROJECTS. Only published CMS works may be showcased.
  const value: ServicePageData = {
    ...servicePageFromCms(null, [], fallback),
    stats: HOME_FALLBACK.stats,
    testimonials: HOME_FALLBACK.testimonials,
  }
  FALLBACK_PAGES.set(slug, value)
  return value
}

/**
 * A service page needs four requests: the page document, the legacy projects
 * collection (only a fallback when the CMS read fails), the home document for
 * the shared Experience band and testimonials, and the published projects that
 * actually drive the carousel. Any one may fail on its own without discarding
 * the others.
 */
export function useServicePage(slug: string): ServicePageData {
  const fallback = SERVICE_FALLBACKS[slug] ?? SERVICE_FALLBACKS['web-design']
  const initial = fallbackData(slug, fallback)
  const [loaded, setLoaded] = useState<{ slug: string; data: ServicePageData } | null>(null)

  useEffect(() => {
    let active = true

    void Promise.all([
      fetchEnvelope<ServicePagePayload>(`/pages/${encodeURIComponent(slug)}`),
      fetchEnvelope<CmsProject[]>('/collections/projects'),
      fetchEnvelope<HomePayload>('/home'),
      fetchAllProjects(),
    ]).then(([page, projects, home, published]) => {
      if (!active) return
      const homeView = home?.data ? homeFromCms(home.data) : HOME_FALLBACK
      setLoaded({
        slug,
        data: {
          ...servicePageFromCms(
            page?.data ?? null,
            projects?.data,
            fallback,
            published ?? [],
          ),
          stats: homeView.stats,
          testimonials: homeView.testimonials,
        },
      })
    })

    return () => {
      active = false
    }
  }, [slug, fallback])

  return loaded?.slug === slug ? loaded.data : initial
}

// --- Case studies (cms-projects-spec.md §9.2) --------------------------------------

/**
 * Published project cards from the CMS. `null` while the request is in flight
 * and on failure — the caller keeps its existing (fallback) content.
 */
export function useProjects(
  options: { category?: string; featured?: boolean; limit?: number } = {},
): ProjectCardData[] | null {
  const [cards, setCards] = useState<ProjectCardData[] | null>(null)
  const key = JSON.stringify(options)

  useEffect(() => {
    let active = true
    void fetchProjects(options).then((list) => {
      if (active && list) setCards(list.projects)
    })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return cards
}

/** The CMS categories, in editorial order. `null` while loading / on failure. */
export function useProjectCategories(): ProjectCategory[] | null {
  const [categories, setCategories] = useState<ProjectCategory[] | null>(null)

  useEffect(() => {
    let active = true
    void fetchProjectCategories().then((data) => {
      if (active && data) setCategories(data)
    })
    return () => {
      active = false
    }
  }, [])

  return categories
}

export type ProjectResult =
  | { state: 'loading'; project: null }
  | { state: 'ok'; project: ProjectDetailData }
  | { state: 'redirect'; to: string }
  | { state: 'missing'; project: null }

/**
 * One case study. Reads through the shared detail cache (a card hover
 * prefetches it, §9.7); `?preview=<token>` fetches a draft directly and is
 * never cached. `missing` covers unknown slugs and drafts without a token;
 * `redirect` is a renamed slug keeping its old URL alive (§5.1).
 */
export function useProject(slug: string): ProjectResult {
  const [result, setResult] = useState<ProjectResult>({ state: 'loading', project: null })
  const [params] = useSearchParams()
  const previewToken = params.get('preview')

  useEffect(() => {
    let active = true
    setResult({ state: 'loading', project: null })

    const promise: Promise<DetailResult> = previewToken
      ? fetchProjectPreview(slug, previewToken).then((data) =>
          data ? { kind: 'ok', project: data } : { kind: 'missing' },
        )
      : prefetchProject(slug)

    void promise.then((data) => {
      if (!active) return
      if (data.kind === 'ok') setResult({ state: 'ok', project: data.project })
      else if (data.kind === 'redirect') setResult({ state: 'redirect', to: data.to })
      else setResult({ state: 'missing', project: null })
    })

    return () => {
      active = false
    }
  }, [slug, previewToken])

  return result
}
