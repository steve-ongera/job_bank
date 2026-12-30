// src/components/PrivacyChoices.jsx
import { useEffect, useState } from 'react'
import { readConsent, saveConsent } from '../services/consent'

const NONE = { analytics: false, advertising: false }
const ALL = { analytics: true, advertising: true }

export default function PrivacyChoices() {
  const [view, setView] = useState(() => (readConsent() ? null : 'banner'))
  const [choice, setChoice] = useState(() => ({ ...NONE, ...readConsent() }))

  useEffect(() => {
    const open = () => { setChoice({ ...NONE, ...readConsent() }); setView('settings') }
    window.addEventListener('fj:cookie-settings', open)
    return () => window.removeEventListener('fj:cookie-settings', open)
  }, [])

  const save = value => {
    const withdrawn = readConsent()?.advertising && !value.advertising
    saveConsent(value)
    setView(null)
    if (withdrawn) location.reload()   // unloads third-party ad scripts already on the page
  }
  // Back to the first screen, or close if a choice was already saved
  const back = () => setView(readConsent() ? null : 'banner')

  if (!view) return null

  const row = (key, title, text) => (
    <label className="privacy-row">
      <span><strong>{title}</strong><small>{text}</small></span>
      <input type="checkbox" checked={key ? choice[key] : true} disabled={!key}
        onChange={e => setChoice({ ...choice, [key]: e.target.checked })} />
    </label>
  )

  return (
    <div className="privacy-overlay">
      <div className="privacy-panel" role="dialog" aria-labelledby="privacy-title">
        <div className="privacy-body">
          {view === 'banner'
            ? <>
              <h2 id="privacy-title">We care about your privacy</h2>
              <p>We use essential storage to run AeroMarine. With your permission, we also use cookies for analytics and advertising.</p>
            </>
            : <>
              <h2 id="privacy-title">Cookie preferences</h2>
              {row(null, 'Essential', 'Login and your cookie choice. Always on.')}
              {row('analytics', 'Analytics', 'Helps us understand how the site is used.')}
              {row('advertising', 'Advertising', 'Lets ad partners such as Google set cookies to choose ads.')}
            </>}

          <div className="privacy-actions">
            {view === 'banner'
              ? <button type="button" className="linklike" onClick={() => setView('settings')}>Manage preferences</button>
              : <button type="button" className="linklike" onClick={back}>{readConsent() ? 'Close' : 'Back'}</button>}
            <div className="privacy-buttons">
              {view === 'settings' && <button type="button" className="btn ghost" onClick={() => save(choice)}>Save my choices</button>}
              <button type="button" className="btn" onClick={() => save(NONE)}>Reject optional</button>
              <button type="button" className="btn" onClick={() => save(ALL)}>Accept all</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}