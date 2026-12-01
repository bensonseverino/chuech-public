import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { initGA, trackPageView } from '@/lib/analytics'

/**
 * Google Analytics 4 (SEO spec Step 10).
 *
 * Mounted once in RootLayout. GA4 is initialized on the first user
 * interaction (click or keypress) so page-load speed is protected. Page
 * views are tracked on every route change after initialization.
 */
export default function GoogleAnalytics() {
  const { pathname, search } = useLocation()

  // Initialize GA4 on the first interaction, then record the current view.
  useEffect(() => {
    let done = false
    const start = () => {
      if (done) return
      done = true
      window.removeEventListener('click', start, true)
      window.removeEventListener('keydown', start, true)
      initGA()
      trackPageView(pathname + search, document.title)
    }
    window.addEventListener('click', start, true)
    window.addEventListener('keydown', start, true)
    return () => {
      window.removeEventListener('click', start, true)
      window.removeEventListener('keydown', start, true)
    }
  }, [pathname, search])

  // Track page views on subsequent route changes.
  useEffect(() => {
    trackPageView(pathname + search, document.title)
  }, [pathname, search])

  return null
}
