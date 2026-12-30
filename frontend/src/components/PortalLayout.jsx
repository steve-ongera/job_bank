// src/components/PortalLayout.jsx
import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import PageLoader from './PageLoader.jsx'

export default function PortalLayout({ title, base, links, role }) {
  const { logout, user } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [toggled, setToggled] = useState(false)
  const [closed, setClosed] = useState({})
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')
  const search = useRef(null)

  const all = links.flatMap(l => l.items || [l])
  const path = pathname.replace(/\/$/, '')
  const current = all.find(([p]) => path === (p ? `${base}/${p}` : base))
  const found = q ? all.filter(([, , label]) => label.toLowerCase().includes(q.toLowerCase())) : []
  const name = user?.name || user?.username || role
  const has = p => all.some(([x]) => x === p)

  useEffect(() => { setMenu(false); setQ(''); if (window.matchMedia('(max-width: 900px)').matches) setToggled(false) }, [pathname])
  useEffect(() => {
    const key = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search.current?.focus() }
      if (e.key === 'Escape') { setMenu(false); setQ('') }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const item = ([p, icon, label]) =>
    <NavLink end key={label} to={`${base}/${p}`}><i className={`bi bi-${icon}`} /> {label}</NavLink>
  const fullscreen = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()

  return <div className={`portal${toggled ? ' is-toggled' : ''}`}>
    <aside className="portal__side">
      <div className="portal__brand"><i className="bi bi-airplane-engines" /> AeroMarine</div>
      <nav className="portal__links">
        {links.map(l => !l.items ? item(l) : <div key={l.title}>
          <button className={`portal__group${closed[l.title] ? ' is-closed' : ''}`} onClick={() => setClosed({ ...closed, [l.title]: !closed[l.title] })}>
            {l.title} <i className="bi bi-chevron-down" />
          </button>
          {!closed[l.title] && <div className="portal__tree">{l.items.map(item)}</div>}
        </div>)}
      </nav>
      <div className="portal__foot"><i className="bi bi-mortarboard" /><div><strong>{title} © {new Date().getFullYear()}</strong><small>v1.0.0</small></div></div>
    </aside>
    <button className="portal__backdrop" aria-label="Close menu" onClick={() => setToggled(false)} />
    <div className="portal__body">
      <header className="portal__bar">
        <div className="portal__left">
          <button className="portal__icon" aria-label="Toggle menu" onClick={() => setToggled(t => !t)}><i className="bi bi-list" /></button>
          <span>{current?.[2]}</span>
        </div>
        <form className="portal__search" onSubmit={e => { e.preventDefault(); if (found[0]) navigate(`${base}/${found[0][0]}`) }}>
          <i className="bi bi-search" />
          <input ref={search} value={q} onChange={e => setQ(e.target.value)} placeholder="Search pages..." aria-label="Search pages" />
          <kbd>Ctrl K</kbd>
          {found.length > 0 && <div className="portal__menu">{found.map(([p, icon, label]) =>
            <Link key={label} to={`${base}/${p}`} onClick={() => setQ('')}><i className={`bi bi-${icon}`} /> {label}</Link>)}</div>}
        </form>
        <div className="portal__right">
          <button className="portal__icon portal__full" aria-label="Full screen" onClick={fullscreen}><i className="bi bi-arrows-fullscreen" /></button>
          {has('applications') && <button className="portal__icon" aria-label="Applications" onClick={() => navigate(`${base}/applications`)}><i className="bi bi-bell" /></button>}
          {has('messages') && <button className="portal__icon" aria-label="Messages" onClick={() => navigate(`${base}/messages`)}><i className="bi bi-chat-left" /></button>}
          <div className="portal__user">
            <button className="portal__userbtn" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <span className="portal__avatar">{name.slice(0, 2).toUpperCase()}</span>
              <span className="portal__who"><strong>{name}</strong><small>{role}</small></span>
              <i className="bi bi-chevron-down" />
            </button>
            {menu && <div className="portal__menu portal__menu--right">
              <Link to="/"><i className="bi bi-globe" /> View website</Link>
              <button onClick={() => { logout() }}><i className="bi bi-box-arrow-left" /> Log out</button>
            </div>}
          </div>
        </div>
      </header>
      <main className="portal__main"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
    </div>
  </div>
}