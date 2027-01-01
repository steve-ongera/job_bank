// src/pages/auth/Login.jsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, token } from '../../services/api'
import AuthShell from '../../components/AuthShell.jsx'

export default function Login() {
  const [challenge, setChallenge] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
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
        token.set(res.token, remember)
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
    <AuthShell tab="login">
      {challenge && <p className="login-subtitle u-mb-3">Enter the 6-digit code we emailed you. It expires in 10 minutes.</p>}
      {error && <p className="login-error" role="alert"><i className="bi bi-exclamation-circle" /> {error}</p>}
      {info && <p className="login-subtitle" role="status">{info}</p>}

      <form className="reg-form" onSubmit={submit}>
        {!challenge ? <>
          <input className="login-input" aria-label="Email or username" placeholder="Email or username" autoComplete="username"
            required value={username} onChange={e => setUsername(e.target.value)} />
          <div className="reg-password">
            <input className="login-input" type={show ? 'text' : 'password'} aria-label="Password" placeholder="Password"
              autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" className="login-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              <i className={`bi bi-eye${show ? '-slash' : ''}`} />
            </button>
          </div>
          <div className="auth-row">
            <label><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Keep me logged in</label>
            <Link to="/reset-password">Forgot password?</Link>
          </div>
        </> : <input className="login-input login-code" aria-label="Code" placeholder="Code" inputMode="numeric" autoComplete="one-time-code"
          pattern="\d{6}" maxLength={6} required autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />}
        <button className="login-submit" disabled={busy}>{busy ? 'Please wait…' : challenge ? 'Verify and sign in' : 'Log In'}</button>
      </form>

      {challenge
        ? <div className="login-links">
            <button type="button" className="linklike" onClick={resend}>Send a new code</button>
            <button type="button" className="linklike" onClick={restart}>Start again</button>
          </div>
        : <p className="login-register">Don’t have an account? <Link to="/register">Sign Up</Link></p>}
    </AuthShell>
  )
}
