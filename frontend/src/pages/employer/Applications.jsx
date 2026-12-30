// src/pages/employer/Applications.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import { PageHead, Pager, Avatar, fetchAll, saveCv } from '../../components/ui.jsx'
import { api } from '../../services/api'

const STATUSES = ['received', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected']
const SIZE = 10

export default function Applications() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [job, setJob] = useState('')
  const [open, setOpen] = useState(null)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.employer.applications), `employer-applications-${version}`)
  if (!data) return <Status error={error} />

  const rows = data.filter(a => (!status || a.status === status) && (!job || a.job_title === job) &&
    `${a.full_name} ${a.email} ${a.job_title}`.toLowerCase().includes(q.toLowerCase()))
  const jobTitles = [...new Set(data.map(a => a.job_title))].sort()
  const clear = () => {
    setQ('')
    setStatus('')
    setJob('')
    setPage(1)
  }
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))

  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) }
    catch (err) { setFailed(err.message) }
  }
  const download = async a => {
    setFailed('')
    try {
      saveCv(await api.downloadCv(a.id, 'employer/applications'), a.full_name)
    } catch (err) { setFailed(err.message) }
  }
  return <>
    <PageHead title="Applicants" home="/employer" sub="Candidates who applied to your jobs" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card">
      <div className="filters">
        <input placeholder="Search name, email or job..." value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
        <select value={job} aria-label="Job" onChange={e => { setJob(e.target.value); setPage(1) }}>
          <option value="">All jobs</option>
          {jobTitles.map(title => <option key={title} value={title}>{title}</option>)}
        </select>
        {(q || status || job) && <button onClick={clear}>
          <i className="bi bi-x-lg" /> Clear filters
        </button>}
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Applicant</th><th>Job</th><th>Experience</th><th>Applied</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.slice((current - 1) * SIZE, current * SIZE).map(a => <tr key={a.id}>
          <td><div className="cell-user"><Avatar name={a.full_name} /><div>{a.full_name}<small>{a.email}</small></div></div></td>
          <td>{a.job_title}</td>
          <td>{a.experience_years} yrs</td>
          <td>{new Date(a.created_at).toLocaleDateString('en-KE')}</td>
          <td>
            <select value={a.status} aria-label={`Status of ${a.full_name}`} onChange={e => run(() => api.employer.applications.update(a.id, { status: e.target.value }))}>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </td>
          <td><div className="row-actions">
            <button aria-label="View" onClick={() => setOpen(a)}><i className="bi bi-eye" /></button>
            <button aria-label="Download CV" onClick={() => download(a)}><i className="bi bi-download" /></button>
          </div></td>
        </tr>)}</tbody>
      </table></div>
      {!rows.length && <div className="empty"><i className="bi bi-inbox" />No applications match</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <Modal open={!!open} title={open?.full_name} size="lg" onClose={() => setOpen(null)}
      footer={open && <>
        <a className="btn btn--outline-primary" href={`mailto:${open.email}`}>Email candidate</a>
        <button className="btn" onClick={() => download(open)}>Download CV</button>
      </>}>
      {open && <dl className="kv">
        <dt>Job</dt><dd>{open.job_title}</dd>
        <dt>Email</dt><dd>{open.email}</dd>
        <dt>Phone</dt><dd>{open.phone}</dd>
        <dt>Experience</dt><dd>{open.experience_years} years</dd>
        <dt>Cover letter</dt><dd className="pre">{open.cover_letter || 'None provided'}</dd>
      </dl>}
    </Modal>
  </>
}