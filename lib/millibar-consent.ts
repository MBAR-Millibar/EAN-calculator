/**
 * Shared Google Analytics consent for every *.millibar.io website.
 *
 * The choice is kept in the `mbar_consent` cookie (granted | denied) on `.millibar.io`, so one
 * decision applies to millibar.io and all its subdomains, and changing it on any of them changes
 * it everywhere. The Millibar app reads and writes the same cookie. On other hosts (previews,
 * localhost) the cookie is host-only. Keep this file identical across the Millibar sites.
 */

export type Consent = 'accepted' | 'declined'

export const CONSENT_COOKIE = 'mbar_consent'
export const CONSENT_CHANGE_EVENT = 'mbar-consent-change'
export const CONSENT_OPEN_EVENT = 'mbar-consent-open'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180
const PARENT_DOMAIN = 'millibar.io'

function cookieDomain(): string | null {
  const host = window.location.hostname
  return host === PARENT_DOMAIN || host.endsWith(`.${PARENT_DOMAIN}`) ? `.${PARENT_DOMAIN}` : null
}

function readCookie(): Consent | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${CONSENT_COOKIE}=(granted|denied)`))
  if (!match) return null
  return match[1] === 'granted' ? 'accepted' : 'declined'
}

function writeCookie(value: Consent) {
  const domain = cookieDomain()
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${CONSENT_COOKIE}=${value === 'accepted' ? 'granted' : 'denied'}; Max-Age=${MAX_AGE_SECONDS}; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ''}${secure}`
}

/** Removes Google Analytics cookies on this host and every parent domain, including .millibar.io. */
function clearAnalyticsCookies() {
  const labels = window.location.hostname.split('.')
  const domains = labels.map((_, index) => labels.slice(index).join('.')).filter((domain) => domain.includes('.'))
  const names = document.cookie
    .split(';')
    .map((pair) => pair.split('=')[0].trim())
    .filter((name) => name === '_ga' || name.startsWith('_ga_') || name === '_gid')
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; Path=/`
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.${domain}`
  }
}

/**
 * The visitor's current choice, or null if they have not decided yet. A choice saved by this site
 * before the shared cookie existed (in localStorage under `legacyKey`) is moved into the cookie once,
 * so nobody is asked twice.
 */
export function readConsent(legacyKey?: string): Consent | null {
  const fromCookie = readCookie()
  if (fromCookie) return fromCookie
  if (!legacyKey) return null
  try {
    const legacy = localStorage.getItem(legacyKey)
    if (legacy === 'accepted' || legacy === 'declined') {
      writeCookie(legacy)
      localStorage.removeItem(legacyKey)
      return legacy
    }
  } catch {}
  return null
}

/** Saves the choice for all *.millibar.io sites and tells this page about it. */
export function writeConsent(value: Consent, gaIds: string[] = []) {
  for (const id of gaIds) (window as unknown as Record<string, boolean>)[`ga-disable-${id}`] = value !== 'accepted'
  writeCookie(value)
  if (value === 'declined') clearAnalyticsCookies()
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_CHANGE_EVENT, { detail: value }))
}

/** Calls back when the choice changes here, or on another subdomain while this tab was in the background. */
export function onConsentChange(callback: (value: Consent | null) => void, gaIds: string[] = []): () => void {
  let last = readCookie()
  const onChange = (event: Event) => {
    last = (event as CustomEvent<Consent>).detail
    callback(last)
  }
  const onVisible = () => {
    if (document.visibilityState !== 'visible') return
    const current = readCookie()
    if (current === last) return
    last = current
    for (const id of gaIds) (window as unknown as Record<string, boolean>)[`ga-disable-${id}`] = current !== 'accepted'
    callback(current)
  }
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, onChange)
    document.removeEventListener('visibilitychange', onVisible)
  }
}

/** Reopens the consent banner, from a "Cookie settings" link. */
export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))
}

/** The banner sentence, the same on every Millibar website. */
export const CONSENT_TEXT =
  'With your consent we use Google Analytics cookies to see how Millibar websites are used. Your choice applies to millibar.io and all its subdomains, and you can change it at any time under “Cookie settings”.'
