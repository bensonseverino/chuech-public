import { TransitionLink } from '@/components/TransitionLink'
import { SERVICE_CATALOG } from '@/content/service-catalog'

/**
 * Service filter chips for /work (bagel-bar spec §5.3): an "All work" chip plus
 * one per catalog service. The active filter lives in `?service=` so a filtered
 * grid is shareable and the back button restores the previous filter.
 */
export default function WorkFilters({ active }: { active?: string }) {
  const chips = [
    { slug: '', name: 'All work' },
    ...SERVICE_CATALOG.map((service) => ({ slug: service.slug, name: service.name })),
  ]

  return (
    <nav
      aria-label="Filter work by service"
      className="mb-[25px] flex flex-wrap gap-[8px] px-[18px] md:mb-[30px]"
    >
      {chips.map((chip) => {
        const isActive = (chip.slug || undefined) === (active || undefined)
        const href = chip.slug ? `/work?service=${chip.slug}` : '/work'

        return (
          <TransitionLink
            key={chip.slug || 'all'}
            to={href}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex min-h-[38px] items-center rounded-pill border px-[16px] text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian ${
              isActive
                ? 'border-obsidian bg-obsidian text-white'
                : 'border-obsidian/20 bg-white text-obsidian hover:bg-primary/30'
            }`}
          >
            {chip.name}
          </TransitionLink>
        )
      })}
    </nav>
  )
}