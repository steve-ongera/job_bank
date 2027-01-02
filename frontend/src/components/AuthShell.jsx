// Split-screen frame for the sign-in and sign-up pages
import { Link } from 'react-router-dom'
import art from '../assets/auth-illustration.webp'
import logo from '../assets/aeromarine-logo.svg'
import '../styles/portal.css'
import '../styles/auth.css'

export default function AuthShell({ tab, back, children }) {
  return <div className="login-page auth">
    <div className="auth-split">
      <aside className="auth-side">
        <img src={art} alt="" />
      
        <p>Find vacancies, apply with your CV and follow every application in one place.</p>
        <p>Having trouble signing in? <Link to="/contact">Get in touch</Link></p>
      </aside>

      <main className="auth-main">
        <div className="auth-box">
          <p className="auth-back">{back
            ? <button type="button" className="linklike" onClick={back}><i className="bi bi-arrow-left" /> Back</button>
            : <Link to="/"><i className="bi bi-arrow-left" /> Home</Link>}</p>
          <h1 className="login-title">
            <Link to="/"><img src={logo} alt="AeroMarine" height="52" style={{ display: 'block', margin: 'auto', maxWidth: '100%' }} /></Link>
          </h1>
          <nav className="auth-tabs">
            <Link className={tab === 'register' ? 'on' : ''} to="/register">Sign Up</Link>
            <Link className={tab === 'login' ? 'on' : ''} to="/login">Log In</Link>
          </nav>
          {children}
        </div>
      </main>
    </div>
  </div>
}