// src/pages/auth/ResetPassword.jsx: asks for a reset link, or sets the new password
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../services/api'
import AuthShell from '../../components/AuthShell.jsx'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const uid = params.get('uid'), resetToken = params.get('token')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [email, setEmail] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { document.title = 'Reset password | AeroMarine' }, [])

  const submit = async e => {
    e.preventDefault()
    if (uid && password !== confirm) return setError('The two passwords do not match.')
    setBusy(true); setError('')
    try {
      const res = await (uid ? api.account.reset({ uid, token: resetToken, password }) : api.account.forgot({ email }))
      setDone(res.detail)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  const passwordInput = (label, value, onChange) => <input className="login-input" type={show ? 'text' : 'password'}
    aria-label={label} placeholder={label} autoComplete="new-password" minLength={8} required
    value={value} onChange={e => onChange(e.target.value)} />

  return <AuthShell>
    <p className="login-subtitle reg-intro">{uid ? 'Choose a new password' : 'Enter your email and we will send you a reset link'}</p>
    {error && <p className="login-error" role="alert"><i className="bi bi-exclamation-circle" /> {error}</p>}

    {done
      ? <p className="login-subtitle" role="status">{done}</p>
      : <form className="reg-form" onSubmit={submit}>
        {uid ? <>
          <div className="reg-password">
            {passwordInput('New password (8 characters or more)', password, setPassword)}
            <button type="button" className="login-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              <i className={`bi bi-eye${show ? '-slash' : ''}`} />
            </button>
          </div>
          {passwordInput('Confirm new password', confirm, setConfirm)}
        </> : <input className="login-input" type="email" aria-label="Email" placeholder="Email" autoComplete="email"
          required value={email} onChange={e => setEmail(e.target.value)} />}
        <button className="login-submit" disabled={busy}>{busy ? 'Please wait…' : uid ? 'Save password' : 'Send reset link'}</button>
      </form>}

    <p className="login-register"><Link to="/login">Back to sign in</Link></p>
  </AuthShell>
}