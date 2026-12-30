import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Alerts() {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.alerts), `alerts-${version}`)
  if (!data) return <Status error={error} />

  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) } catch (err) { setFailed(err.message) }
  }
  const submit = e => {
    e.preventDefault()
    const form = e.target
    run(async () => { await api.alerts.create(Object.fromEntries(new FormData(form))); form.reset() })
  }

  return <>
    <PageHead title="Job alerts" sub="We tell you when a matching job is posted" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}
    <form className="card filters" onSubmit={submit}>
      <input name="keyword" placeholder="Keyword, e.g. captain" />
      <input name="location" placeholder="Location" />
      <select name="sector" aria-label="Sector"><option value="">Any sector</option>
        <option value="aviation">Aviation</option><option value="marine">Marine</option></select>
      <button className="btn">Create alert</button>
    </form>
    {data.map(a => <div className="box u-mt-3" key={a.id}>
      {a.keyword || 'Any keyword'}, {a.location || 'any location'}, {a.sector || 'any sector'}{' '}
      <button onClick={() => run(() => api.alerts.remove(a.id))}>Remove</button>
    </div>)}
    {!data.length && <div className="empty">No alerts yet</div>}
  </>
}
