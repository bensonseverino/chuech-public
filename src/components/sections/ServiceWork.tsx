import ProjectCarousel from './ProjectCarousel'
import type { ProjectView } from '../../content/live/types'

type ServiceWorkProps = {
  heading: string
  viewAll: { label: string; to: string }
  projects: ProjectView[]
  regionLabel: string
}

/**
 * The "work done under this service" carousel on a Service page (bagel-bar
 * spec §5.2): reuses the shared ProjectCard through ProjectCarousel, filtered
 * by the service's primary assignment so a project leads with one page only.
 */
export default function ServiceWork({ heading, viewAll, projects, regionLabel }: ServiceWorkProps) {
  if (projects.length === 0) return null

  return (
    <ProjectCarousel
      heading={heading}
      viewAll={viewAll}
      projects={projects}
      regionLabel={regionLabel}
    />
  )
}