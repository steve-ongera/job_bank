import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

const titles = { shortlisted: 'Shortlisted candidates', interviews: 'Interviews', offers: 'Job offers', placements: 'Placements' }
const date = v => new Date(v).toLocaleDateString('en-KE', { dateStyle: 'medium' })

export default function Pipeline({ view }) {
  const role = localStorage.getItem('fj_role')
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => api.hiring.pipeline(), `${view}-${version}`)
  if (!data) return <Status error={error} />

  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) } catch (err) { setFailed(err.message) }
  }
  const submit = e => {
    e.preventDefault()
    const form = e.target
    const body = Object.fromEntries(new FormData(form))
    if (body.scheduled_at) body.scheduled_at = new Date(body.scheduled_at).toISOString()
    const send = view === 'offers' ? api.hiring.offer : api.hiring.schedule
    run(async () => { await send(body); form.reset() })
  }
  const answer = (id, value) => window.confirm(`Mark this offer as ${value}?`) && run(() => api.hiring.respond(id, value))
  const detail = r => ({
    interviews: `${new Date(r.when).toLocaleString('en-KE')}, ${r.where}`,
    offers: `${r.salary}, starts ${r.start && date(r.start)}, ${r.status}. ${r.message || ''}`,
  })[view] || r.email

  return <>
    <PageHead title={titles[view]} sub="Hiring progress" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    {role === 'employer' && (view === 'offers' || view === 'interviews') && <form className="card filters" onSubmit={submit}>
      <select name="application" required defaultValue="">
        <option value="" disabled>Choose candidate</option>
        {data.candidates.map(c => <option key={c.application} value={c.application}>{c.candidate}, {c.job}</option>)}
      </select>
      {view === 'offers' ? <>
        <input name="salary" type="number" min="1" placeholder="Monthly salary (KES)" required />
        <input name="start_date" type="date" aria-label="Start date" required />
        <input name="message" placeholder="Message" />
      </> : <>
        <input name="scheduled_at" type="datetime-local" aria-label="Date and time" required />
        <input name="venue_or_link" placeholder="Venue or meeting link" required />
      </>}
      <button className="btn">{view === 'offers' ? 'Send offer' : 'Schedule'}</button>
    </form>}

    <div className="table-wrap u-mt-3"><table>
      <thead><tr><th>Candidate</th><th>Job</th><th>Details</th><th>Action</th></tr></thead>
      <tbody>{data[view].map(r => <tr key={r.id}>
        <td>{r.candidate}</td><td>{r.job}</td><td>{detail(r)}</td>
        <td>{view === 'offers' && r.status === 'sent' && <>
          {role === 'seeker' && <><button onClick={() => answer(r.id, 'accepted')}>Accept</button>{' '}
            <button onClick={() => answer(r.id, 'declined')}>Decline</button></>}
          {role === 'employer' && <button onClick={() => answer(r.id, 'withdrawn')}>Withdraw</button>}
        </>}</td>
      </tr>)}</tbody>
    </table>{!data[view].length && <div className="empty">Nothing here yet</div>}</div>
  </>
}
