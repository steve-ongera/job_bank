import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../services/api'
import '../../styles/portal.css'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const uid = params.get('uid'), resetToken = params.get('token')
  const [message, setMessage] = useState('')

  const submit = async e => {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.target))
    try {
      const res = await (uid ? api.account.reset({ ...body, uid, token: resetToken }) : api.account.forgot(body))
      setMessage(res.detail)
    } catch (err) { setMessage(err.message) }
  }

  return <div className="login-page"><div className="login-card">
    <div className="login-header"><h1 className="login-title">AeroMarine</h1>
      <p className="login-portal">{uid ? 'Choose a new password' : 'Reset password'}</p></div>
    {message && <p className="login-subtitle" role="status">{message}</p>}
    <form onSubmit={submit}>
      <div className="login-field">
        <label className="login-float-label" htmlFor="value">{uid ? 'New password' : 'Email'}</label>
        <input key={uid ? 'password' : 'email'} id="value" className="login-input" required
          name={uid ? 'password' : 'email'} type={uid ? 'password' : 'email'} />
      </div>
      <button className="login-submit">{uid ? 'Save password' : 'Send reset link'}</button>
    </form>
    <p className="login-register"><Link to="/login">Back to sign in</Link></p>
  </div></div>
}
