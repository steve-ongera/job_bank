import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const keys = { interview: 'Interview invitation', offer: 'Job offer', job_alert: 'Job alert', reset: 'Password reset' }
const hints = { interview: '{name} {job} {details}', offer: '{name} {job} {details}', job_alert: '{name} {job}', reset: '{link}' }

export default function EmailTemplates() {
  const [version, setVersion] = useState(0)
  const [key, setKey] = useState('interview')
  const [message, setMessage] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.templates), `templates-${version}`)
  if (!data) return <Status error={error} />
  const current = data.find(t => t.key === key)

  const submit = async e => {
    e.preventDefault()
    const body = { key, ...Object.fromEntries(new FormData(e.target)) }
    if (key === 'reset' && !body.body.includes('{link}')) return setMessage('The reset email must include {link}.')
    try {
      await (current ? api.templates.update(current.id, body) : api.templates.create(body))
      setMessage('Saved'); setVersion(v => v + 1)
    } catch (err) { setMessage(err.message) }
  }

  return <>
    <PageHead title="Email templates" sub="Until you save one, the built-in text is used" />
    {message && <p role="status">{message}</p>}
    <div className="card filters"><select value={key} aria-label="Template" onChange={e => { setKey(e.target.value); setMessage('') }}>
      {Object.entries(keys).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select></div>
    <form className="card card__body u-mt-3" key={`${key}-${current?.id}`} onSubmit={submit}>
      <label className="field">Subject<input name="subject" required defaultValue={current?.subject} /></label>
      <label className="field u-mt-3">Message. You can use {hints[key]}<textarea name="body" rows={8} required defaultValue={current?.body} /></label>
      <button className="btn u-mt-3">Save template</button>
    </form>
  </>
}
