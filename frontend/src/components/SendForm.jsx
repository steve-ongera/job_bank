// src/components/SendForm.jsx
import { useState } from 'react'

export default function SendForm({ send, done, label, children, raw }) {
  const [state, set] = useState({})
  const submit = async e => {
    e.preventDefault()
    const form = new FormData(e.target)
    set({ busy: true })
    try { await send(raw ? form : Object.fromEntries(form)); set({ ok: true }) }
    catch (err) { set({ error: err.message }) }
  }
  if (state.ok) return <p role="status">{done}</p>
  return <form className="stack" onSubmit={submit}>{children}
    {state.error && <p className="error">{state.error}</p>}
    <button className="btn" disabled={state.busy}>{label}</button></form>
}
