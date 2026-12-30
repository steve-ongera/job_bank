import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import '../../styles/portal.css'

const fields = [['full_name', 'Full name', 'text', 'name'], ['email', 'Email', 'email', 'email'], ['password', 'Password', 'password', 'new-password']]

export default function RegisterSeeker() {
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async e => {
    e.preventDefault()
    setBusy(true); setError('')
    try { await api.seeker.register(Object.fromEntries(new FormData(e.target))); setDone(true) }
    catch (err) { setError(Object.values(err.data || {}).flat().join(' ') || err.message) }
    finally { setBusy(false) }
  }

  return <div className="login-page"><div className="login-card">
    <div className="login-header"><h1 className="login-title">AeroMarine</h1><p className="login-portal">Create your account</p></div>
    {error && <p className="login-error" role="alert">{error}</p>}
    {done ? <p className="login-subtitle">Account created. <Link to="/login">Sign in</Link> and we will email you a code.</p>
      : <form onSubmit={submit}>
        {fields.map(([name, label, type, auto]) => <div className="login-field" key={name}>
          <label className="login-float-label" htmlFor={name}>{label}</label>
          <input id={name} name={name} type={type} autoComplete={auto} className="login-input" required />
        </div>)}
        <label className="row"><input type="checkbox" required /> I agree that my details are shared with employers and recruiters when I apply.</label>
        <button className="login-submit" disabled={busy}>Create account</button>
      </form>}
    <p className="login-register">Already registered? <Link to="/login">Sign in</Link></p>
  </div></div>
}
