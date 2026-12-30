// src/pages/admin/Login.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

export default function Login() {
  const nav = useNavigate()
  const { login } = useAuth()
  const [error, setError] = useState('')
  const submit = async e => {
    e.preventDefault()
    try { await login(Object.fromEntries(new FormData(e.target))); nav('/admin') }
    catch (err) { setError(err.message) }
  }
  return <form className="box login" onSubmit={submit}>
    <h1>AeroMarine admin</h1>
    <label>Username<input name="username" required /></label>
    <label>Password<input name="password" type="password" required /></label>
    {error && <p className="error">{error}</p>}
    <button className="btn">Log in</button>
  </form>
}
