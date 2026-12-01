/*
 * Analytics (SEO spec Step 10).
 *
 * The Google Tag Manager container is loaded from index.html. The GA4
 * measurement ID comes from VITE_GA_ID. GA4 is initialized only after the
 * first user interaction to protect page-load speed (spec §10). Events are
 * pushed to dataLayer so both GTM and direct gtag work.
 */
const GA_ID = import.meta.env.VITE_GA_ID

declare global {
  interface Window {
    dataLayer: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

let initialized = false

function ensureGtag() {
  if (!window.dataLayer) window.dataLayer = []
  if (typeof window.gtag !== 'function') {
    window.gtag = (...args: unknown[]) => {
      window.dataLayer.push(args)
    }
  }
}

/** Initialize GA4: set default consent (deny storage) and config the ID.
 *  Called once after the first user interaction. No-op if VITE_GA_ID is unset. */
export function initGA() {
  if (initialized) return
  initialized = true
  ensureGtag()
  window.gtag?.('consent', 'default', {
    ad_storage: 'deny',
    analytics_storage: 'deny',
    wait_for_update: 500,
  })
  if (GA_ID) {
    window.gtag?.('config', GA_ID, {
      send_page_view: false, // page views are sent manually on route change
    })
  }
}

/** Send a page view. Call on route changes; no-op before initGA. */
export function trackPageView(path: string, title: string) {
  if (!initialized) return
  ensureGtag()
  window.gtag?.('event', 'page_view', {
    page_path: path,
    page_title: title,
    ...(GA_ID ? { send_to: GA_ID } : {}),
  })
}

/** Track a named event with optional params; no-op before initGA. */
export function trackEvent(name: string, params?: Record<string, unknown>) {
  if (!initialized) return
  ensureGtag()
  window.gtag?.('event', name, { ...(GA_ID ? { send_to: GA_ID } : {}), ...params })
}

/** Track a contact-form submission. */
export function trackFormSubmit(formName: string) {
  trackEvent('form_submit', { form_name: formName, method: 'form' })
}

/** Track a click on an email or phone link. */
export function trackLinkClick(linkType: 'email' | 'phone', target: string) {
  trackEvent('click', { link_type: linkType, link_target: target })
}
