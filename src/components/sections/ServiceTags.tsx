import Container from '@/components/primitives/Container'
import OutlineChip from '@/components/primitives/OutlineChip'
import type { ProjectServicesData } from '@/cms/projects'
import { SERVICE_CATALOG, serviceRoute, isServiceSlug, type ServiceSlug } from '@/content/service-catalog'
import { tagPills } from '@/content/project-layout'

type ServiceTagsProps = {
  services: ProjectServicesData
  customTags: string[]
}

/**
 * The pill row under the last story panel (bagel-bar spec §1.3): chosen
 * sub-services in catalog order, then free-text custom tags. Service names
 * themselves are links to their Services page; sub-services are plain pills.
 */
export default function ServiceTags({ services, customTags }: ServiceTagsProps) {
  // The API's `primary`/`selected` are plain strings (a stored slug can predate
  // the catalog); narrow them to the catalog union for the shared tagPills().
  const forPills = {
    ...(services.primary && isServiceSlug(services.primary) ? { primary: services.primary as ServiceSlug } : {}),
    selected: services.selected.filter(isServiceSlug),
    subServices: services.subServices,
  }
  const pills = tagPills(forPills, customTags)
  if (pills.length === 0) return null

  // The selected service names link out; sub-service names are plain pills.
  const serviceLinks = new Map(
    (services.selected ?? []).map((slug) => {
      const entry = SERVICE_CATALOG.find((service) => service.slug === slug)
      return [slug, entry ? { name: entry.name, route: serviceRoute(slug) } : null]
    }),
  )

  return (
    <section aria-label="Services and tags" className="pb-[50px] md:pb-[62px] lg:pb-[80px]">
      <Container>
        <ul className="flex flex-wrap gap-[8px]">
          {pills.map((pill) => {
            const link = [...serviceLinks.values()].find((entry) => entry?.name === pill)
            return (
              <li key={pill}>
                {link ? (
                  <a
                    href={link.route}
                    className="inline-flex items-center rounded-pill border border-obsidian/15 bg-white px-[14px] py-[6px] text-[13px] font-medium text-obsidian transition-colors hover:bg-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian"
                  >
                    {pill}
                  </a>
                ) : (
                  <OutlineChip>{pill}</OutlineChip>
                )}
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}