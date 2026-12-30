import { useEffect, useRef, useState } from 'react'
import { api } from '../services/api'
import { readConsent } from '../services/consent'

// Your publisher ID (ca-pub-...), in .env as VITE_ADSENSE_CLIENT. Leave empty to run direct banners only.
const CLIENT = import.meta.env.VITE_ADSENSE_CLIENT

// Slots that mount together share one request.
let queue = null
function fetchAd(placement) {
  if (!queue) {
    const q = { names: new Set() }
    q.result = new Promise(resolve => setTimeout(() => {
      queue = null
      api.sponsored.serve([...q.names]).then(resolve, () => resolve({}))
    }, 0))
    queue = q
  }
  queue.names.add(placement)
  return queue.result.then(all => all[placement])
}

// rendered only after the visitor has allowed advertising cookies
function AdsenseUnit({ slot }) {
  const pushed = useRef(false)
  useEffect(() => {
    if (pushed.current) return
    if (!document.getElementById('adsense')) {
      const s = document.createElement('script')
      s.id = 'adsense'; s.async = true; s.crossOrigin = 'anonymous'
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`
      document.head.appendChild(s)
    }
    pushed.current = true
    ;(window.adsbygoogle = window.adsbygoogle || []).push({})
  }, [])
  return <ins className="adsbygoogle" style={{ display: 'block' }} data-ad-client={CLIENT}
    data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
}

export default function AdSlot({ placement }) {
  const [ad, setAd] = useState(null)
  const box = useRef(null)
  const [, setConsentChanged] = useState(0)

  useEffect(() => {
    const update = () => setConsentChanged(n => n + 1)
    window.addEventListener('fj:consent', update)
    return () => window.removeEventListener('fj:consent', update)
  }, [])

  useEffect(() => {
    let live = true
    fetchAd(placement).then(a => live && setAd(a || null))
    return () => { live = false }
  }, [placement])

  // count a view only once, when at least half the banner is actually on screen
  useEffect(() => {
    if (!ad || ad.kind !== 'image' || !box.current) return
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { api.sponsored.view(ad.id); seen.disconnect() }
    }, { threshold: 0.5 })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [ad])

  if (!ad || (ad.kind === 'adsense' && !(CLIENT && readConsent()?.advertising))) return null
  return (
    <div className={`promo promo-${placement}`} ref={box}>
      <small>Advertisement</small>
      {ad.kind === 'adsense'
        ? <AdsenseUnit slot={ad.adsense_slot} />
        : <a href={ad.link_url} target="_blank" rel="sponsored noopener noreferrer" onClick={() => api.sponsored.click(ad.id)}>
          <img src={ad.image} alt={ad.alt_text} />
        </a>}
    </div>
  )
}
