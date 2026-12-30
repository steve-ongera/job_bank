// Cookie choices, kept in the visitor's own browser.
const KEY = 'fj_consent'
const VERSION = 1            // bump to ask everyone again when the categories change
const MAX_AGE = 180 * 864e5  // ask again after about six months

export function readConsent() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY))
    return c && c.version === VERSION && Date.now() - c.at < MAX_AGE ? c : null
  } catch { return null }
}

export function saveConsent({ analytics, advertising }) {
  try { localStorage.setItem(KEY, JSON.stringify({ version: VERSION, at: Date.now(), analytics, advertising })) } catch { /* storage blocked */ }
  window.dispatchEvent(new Event('fj:consent'))
}

export const openCookieSettings = () => window.dispatchEvent(new Event('fj:cookie-settings'))
