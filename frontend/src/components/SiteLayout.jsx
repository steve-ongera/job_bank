// src/components/SiteLayout.jsx
import { Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import PageLoader from './PageLoader.jsx'
import SuggestInput from './SuggestInput.jsx'
import SeasonalDecor from './SeasonalDecor.jsx'
import { api } from '../services/api'
import logo from '../assets/aeromarine-logo.svg'

const footerColumns = [
  ['Candidates', ['Job Listing', 'CV Review', 'CV Job Description Matcher', 'Blog', 'CV Writing', 'Job Trends', 'Tax Calculator', 'Companies Hiring']],
  ['Companies', ['Post a Job', 'Recruitment Service', 'Shortlisting', 'Candidate Search', 'ATS Integration', 'HR Resources', 'HR Glossary', 'Job Descriptions']],
  ['Sharing', ['Job Widget', 'XML Feed', 'Sitemap (HTML)', 'Testimonials', 'Help - FAQs', 'Advertise']],
  ['AeroMarine Sites', ['AeroMarine Kenya', 'AeroMarine Uganda', 'AeroMarine Tanzania', 'AeroMarine Rwanda', 'AeroMarine South Africa']],
]

// floats at the bottom right of the screen
const toTopStyle = {
  position: 'fixed', right: 20, bottom: 20, zIndex: 900, width: 44, height: 44, margin: 0, padding: 0,
  borderRadius: '50%', borderBottom: '1px solid var(--line)', boxShadow: '0 4px 12px rgba(0,0,0,.2)',
}

export default function SiteLayout() {
  const nav = useNavigate()
  const { key } = useLocation()
  const [menu, setMenu] = useState(false)
  const [detailed, setDetailed] = useState(false)
  // close the phone menu after any navigation
  useEffect(() => setMenu(false), [key])
  const [occasion, setOccasion] = useState(null)
  useEffect(() => { api.occasion().then(setOccasion).catch(() => {}) }, [])
  const search = e => {
    e.preventDefault()
    const f = Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v))
    nav('/?' + new URLSearchParams(f))
  }
  return <>
    <header className="site-header"><div className="wrap top">
      <Link to="/" className="logo">
        <img src={logo} alt="AeroMarine" height="36" style={{ display: 'block', width: 'auto', maxWidth: '100%' }} />
      </Link>
      <nav id="site-menu" className={menu ? 'open' : ''}>
        <Link to="/?sector=aviation">Aviation</Link>
        <Link to="/?sector=marine">Marine</Link>
        <Link to="/companies">Companies</Link>
        <Link to="/career-advice">Career advice</Link>
        <Link to="/about">About</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/register">Post jobs</Link>
        <Link to="/employer" className="menu-only">Employers</Link>
      </nav>
      <div className="auth">
        <Link to="/login">Log in</Link>
        <Link className="btn ghost signup" to="/register">Sign up</Link>
        <Link className="btn employers" to="/employer">Employers</Link>
      </div>
      <button type="button" className="menu-btn" aria-label="Menu" aria-expanded={menu} aria-controls="site-menu" onClick={() => setMenu(!menu)}>
        <i className={`bi bi-${menu ? 'x-lg' : 'list'}`} />
      </button>
    </div></header>

    <div className="band">
      <SeasonalDecor occasion={occasion} />
      <form className={`wrap search${detailed ? ' detailed' : ''}`} onSubmit={search}>
        <h2 className="search-title">Search for Jobs</h2>
        <div className="search-main">
          <label><i className="bi bi-briefcase" /><SuggestInput type="job" name="q" placeholder="Company name or job title" aria-label="Company name or job title" /></label>
          <button className="search-icon" aria-label="Search"><i className="bi bi-search" /></button>
        </div>
        <button type="button" className="detail-toggle" aria-expanded={detailed} onClick={() => setDetailed(!detailed)}>
          Detailed Search <i className={`bi bi-chevron-${detailed ? 'up' : 'down'}`} />
        </button>
        <label className="search-location"><i className="bi bi-geo-alt" /><SuggestInput type="location" name="location" placeholder="Location" aria-label="Location" /></label>
        <button className="btn search-go">Search jobs <i className="bi bi-search" /></button>
      </form>
    </div>
    <main className="wrap"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>

    <footer className="site-footer"><div className="wrap">
      <div className="footer-cols">
        {footerColumns.map(([heading, items]) =>
          <div key={heading}>
            <h4>{heading}</h4>
            <ul>{items.map(item => <li key={item}>{item === 'Advertise' ? <Link to="/contact">{item}</Link> : item}</li>)}</ul>
            {heading === 'Sharing' && <div className="footer-social">
              <span className="fb"><i className="bi bi-facebook" aria-label="Facebook" /></span>
              <span className="x"><i className="bi bi-twitter-x" aria-label="X" /></span>
              <span className="in"><i className="bi bi-linkedin" aria-label="LinkedIn" /></span>
            </div>}
          </div>)}
      </div>
      <div className="footer-bottom">
        <span>Copyright © {new Date().getFullYear()} AeroMarine</span>
      </div>
      <button type="button" className="to-top" style={toTopStyle} aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <i className="bi bi-chevron-up" />
      </button>
    </div></footer>
  </>
}