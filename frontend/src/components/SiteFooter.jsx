// src/components/SiteFooter.jsx: website pages only
import { Link } from 'react-router-dom'
import '../styles/footer.css'

const COLUMNS = [
  ['Job seekers', [['Find jobs', '/'], ['Create an account', '/register'], ['Sign in', '/login']]],
  ['Employers', [['Register your company', '/register'], ['Employer sign in', '/login']]],
  ['Companies', [['Companies hiring', '/companies']]],
  ['Career resources', [['Career advice', '/career-advice']]],
  ['Discover more', [['About us', '/about'], ['Contact us', '/contact']]],
]

export default function SiteFooter() {
  return <footer className="site-footer">
    <div className="wrap footer-cols">
      {COLUMNS.map(([title, links]) => <div key={title}>
        <h4>{title}</h4>
        <ul>{links.map(([text, to]) => <li key={text}><Link to={to}>{text}</Link></li>)}</ul>
      </div>)}
    </div>

    <div className="wrap footer-lower">
      <div>
        <Link className="logo" to="/">AeroMarine</Link>
        <div className="footer-social">
          <span className="fb"><i className="bi bi-facebook" /></span>
          <span className="x"><i className="bi bi-twitter-x" /></span>
          <span className="in"><i className="bi bi-linkedin" /></span>
        </div>
      </div>
      <div className="footer-help">
        <Link to="/contact"><i className="bi bi-question-circle" /> Customer support</Link>
        <Link to="/reset-password"><i className="bi bi-question-circle" /> Reset password</Link>
      </div>
      <div className="footer-legal">
        <span>© {new Date().getFullYear()} AeroMarine</span>
        <button type="button" className="linklike" onClick={() => window.dispatchEvent(new Event('fj:cookie-settings'))}>Cookie settings</button>
      </div>
    </div>
    <button type="button" className="to-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
      <i className="bi bi-chevron-up" />
    </button>
  </footer>
}
