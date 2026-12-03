import { TransitionLink } from '@/components/TransitionLink'
import LongArrow from '@/components/primitives/LongArrow'

/**
 * The glass "Work" back pill (bagel-bar spec §2.2): top-left of the hero,
 * keeps the page transition alive so a click back to /work animates correctly.
 */
export default function BackPill() {
  return (
    <TransitionLink
      to="/work"
      className="absolute top-[20px] left-[20px] inline-flex min-h-[44px] items-center gap-[10px] rounded-pill border border-white/20 bg-white/10 px-[20px] text-[14px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:top-[30px] md:left-[30px]"
      aria-label="Back to all work"
    >
      <LongArrow weight="thin" className="w-[34px] rotate-180 md:w-[47px]" />
      Work
    </TransitionLink>
  )
}