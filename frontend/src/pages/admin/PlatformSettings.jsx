import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function PlatformSettings() {
  const [message, setMessage] = useState('')
  const { data, error } = useLoad(() => api.setup.settings(), 'platform-settings')
  if (!data) return <Status error={error} />
  const submit = async e => {
    e.preventDefault()
    const form = e.target
    const body = Object.fromEntries(new FormData(form))
    for (const key of ['allow_seeker_signup', 'allow_employer_signup']) body[key] = form[key].checked
    try { await api.setup.saveSettings(body); setMessage('Saved') } catch (err) { setMessage(err.message) }
  }

  return <>
    <PageHead title="Platform settings" sub="General configuration" />
    {message && <p role="status">{message}</p>}
    <form className="card card__body form-grid" onSubmit={submit}>
      <label className="field">Site name<input name="site_name" defaultValue={data.site_name} required /></label>
      <label className="field">Support email<input name="support_email" type="email" defaultValue={data.support_email} /></label>
      <label className="field">Support phone<input name="support_phone" defaultValue={data.support_phone} /></label>
      <label className="row span-2"><input name="allow_seeker_signup" type="checkbox" defaultChecked={data.allow_seeker_signup} /> Allow job seekers to register</label>
      <label className="row span-2"><input name="allow_employer_signup" type="checkbox" defaultChecked={data.allow_employer_signup} /> Allow employers to register</label>
      <button className="btn">Save</button>
    </form>
  </>
}
