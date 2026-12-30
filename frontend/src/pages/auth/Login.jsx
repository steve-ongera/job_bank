// src/pages/auth/Login.jsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, token } from '../../services/api'
import '../../styles/portal.css'

export default function Login() {
  const [challenge, setChallenge] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { document.title = 'Log in | AeroMarine' }, [])

  const restart = () => { setChallenge(''); setCode(''); setPassword(''); setError(''); setInfo('') }

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(''); setInfo('')
    try {
      if (!challenge) {
        const res = await api.login({ username, password })
        setChallenge(res.challenge)
        setPassword('')
      } else {
        const res = await api.verifyCode({ challenge, code })
        token.set(res.token)
        localStorage.setItem('fj_role', res.role)
        const home = { admin: '/admin', employer: '/employer', hr: '/hr', seeker: '/seeker' }
        location.assign(home[res.role] || '/login')   // full load so auth state is re-read
      }
    } catch (err) {
      setCode('')
      if (err.data?.restart) restart()
      setError(err.message)   // set after restart() so the message stays visible
    } finally { setBusy(false) }
  }

  async function resend() {
    setError(''); setInfo('')
    try { setInfo((await api.resendCode({ challenge })).detail) } catch (err) { setError(err.message) }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <p style={{ margin: '0 0 12px', fontSize: 13 }}>
          <Link to="/"><i className="bi bi-arrow-left" /> Home</Link>
        </p>

        <div className="login-header">
          <h1 className="login-title">AeroMarine</h1>
          <p className="login-portal">{challenge ? 'Verify it is you' : 'Sign in'}</p>
          <p className="login-subtitle">{challenge
            ? 'Enter the 6-digit code we emailed you. It expires in 10 minutes.'
            : 'For job seekers, employers, recruiters and administrators'}</p>
        </div>

        {error && <p className="login-error" role="alert"><i className="bi bi-exclamation-circle" /> {error}</p>}
        {info && <p className="login-subtitle" role="status">{info}</p>}

        <form onSubmit={submit}>
          {!challenge ? <>
            <div className="login-field">
              <label className="login-float-label" htmlFor="username">Email or username</label>
              <input id="username" className="login-input" autoComplete="username" required value={username} onChange={e => setUsername(e.target.value)} />
            </div>
            <div className="login-field" style={{ marginBottom: 8 }}>
              <label className="login-float-label" htmlFor="password">Password</label>
              <input id="password" className="login-input login-input--toggle" type={show ? 'text' : 'password'} autoComplete="current-password"
                required value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" className="login-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                <i className={`bi bi-eye${show ? '-slash' : ''}`} />
              </button>
            </div>
            <p style={{ margin: '0 0 16px', textAlign: 'right', fontSize: 13 }}>
              <Link to="/reset-password">Forgot password?</Link>
            </p>
          </> : <div className="login-field">
            <label className="login-float-label" htmlFor="code">Code</label>
            <input id="code" className="login-input login-code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6}
              required autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
          </div>}
          <button className="login-submit" disabled={busy}>{busy ? 'Please wait…' : challenge ? 'Verify and sign in' : 'Continue'}</button>
        </form>

        {challenge
          ? <div className="login-links">
              <button type="button" className="linklike" onClick={resend}>Send a new code</button>
              <button type="button" className="linklike" onClick={restart}>Start again</button>
            </div>
          : <p className="login-register">New here? <Link to="/register">Create an account</Link></p>}
      </div>
    </div>
  )
}