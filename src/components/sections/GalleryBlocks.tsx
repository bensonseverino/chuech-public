import CmsImage from '@/components/primitives/CmsImage'
import Container from '@/components/primitives/Container'
import { blockAspectRatio, galleryLayout } from '@/content/project-layout'
import type { GalleryBlockData } from '@/cms/projects'

/**
 * One gallery block (bagel-bar spec §1.4): uses the shared layout grid classes
 * and aspect-ratio rule from `project-layout.ts`, so the renderer and the CMS
 * picker can never disagree about what a layout looks like.
 */
function Block({ block }: { block: GalleryBlockData }) {
  const def = galleryLayout(block.layout)
  // A deleted/unknown media id resolves to null (spec §6: one missing image
  // must never break the page). Drop those slots before laying out the grid.
  const items = block.items.filter((item) => item.asset !== null)
  if (items.length === 0) return null
  const ratio = blockAspectRatio(block.ratio, items.length)

  return (
    <li className="min-w-0">
      <div
        className={`grid gap-[12px] md:gap-[18px] ${def.gridClass}`}
        style={ratio ? { aspectRatio: ratio } : undefined}
      >
        {items.map((item, itemIndex) => (
          <div
            key={item.mediaId}
            className={`min-w-0 overflow-hidden rounded-card-lg ${
              def.firstSpansMobile && itemIndex === 0 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <CmsImage
              asset={item.asset}
              sizes="(min-width: 768px) 50vw, 100vw"
              className={ratio ? 'h-full w-full' : 'aspect-[4/5]'}
            />
          </div>
        ))}
      </div>
    </li>
  )
}

/**
 * The full gallery section (bagel-bar spec §2.1): stacked blocks with the
 * repeating layout rhythm. Empty gallery is skipped entirely.
 */
export default function GalleryBlocks({ blocks }: { blocks: GalleryBlockData[] }) {
  if (blocks.length === 0) return null

  return (
    <section aria-label="Gallery" className="pb-[50px] md:pb-[62px] lg:pb-[80px]">
      <Container>
        <ul className="flex flex-col gap-[25px] md:gap-[30px]">
          {blocks.map((block) => (
            <Block key={block.id} block={block} />
          ))}
        </ul>
      </Container>
    </section>
  )
}