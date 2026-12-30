// src/pages/hr/Interviews.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Interviews() {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(
    () => Promise.all([fetchAll(api.hr.interviews), fetchAll(api.hr)]), `hr-interviews-${version}`)
  if (!data) return <Status error={error} />
  const [interviews, applications] = data

  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) }
    catch (err) { setFailed(err.message) }
  }
  const submit = e => {
    e.preventDefault()
    const form = e.target
    const body = Object.fromEntries(new FormData(form))
    body.scheduled_at = new Date(body.scheduled_at).toISOString()
    run(async () => { await api.hr.interviews.create(body); form.reset() })
  }

  return <>
    <PageHead title="Interviews" sub="Schedule and track candidate interviews" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <form className="card filters" onSubmit={submit}>
      <select name="application" required defaultValue="">
        <option value="" disabled>Choose candidate</option>
        {applications.filter(a => !['rejected', 'hired'].includes(a.status)).map(a =>
          <option key={a.id} value={a.id}>{a.full_name}, {a.job_title}</option>)}
      </select>
      <input name="scheduled_at" type="datetime-local" aria-label="Date and time" required />
      <select name="mode" aria-label="Mode">
        <option value="onsite">On site</option>
        <option value="phone">Phone</option>
        <option value="video">Video call</option>
      </select>
      <input name="venue_or_link" placeholder="Venue or meeting link" />
      <button className="btn">Schedule</button>
    </form>

    <div className="table-wrap u-mt-3"><table>
      <thead><tr><th>Candidate</th><th>Job</th><th>When</th><th>Where</th><th>Action</th></tr></thead>
      <tbody>{[...interviews].sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)).map(i => <tr key={i.id}>
        <td>{i.candidate}</td><td>{i.job_title}</td>
        <td>{new Date(i.scheduled_at).toLocaleString('en-KE')}</td>
        <td>{i.venue_or_link || i.mode}</td>
        <td><button onClick={() => window.confirm('Cancel this interview?') && run(() => api.hr.interviews.remove(i.id))}>Cancel</button></td>
      </tr>)}</tbody>
    </table></div>
    {!interviews.length && <div className="empty">No interviews yet</div>}
  </>
}
