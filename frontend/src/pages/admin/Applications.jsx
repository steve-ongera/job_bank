// src/pages/admin/Applications.jsx  (admin, and HR recruiters when hr is true)
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import CvPreview, { typeOf } from '../../components/CvPreview.jsx'
import { PageHead, Pager, Avatar, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

function Documents({ id }) {
  const { data } = useLoad(() => api.documents(id), `documents-${id}`)
  const get = async d => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(await api.downloadDocument(id, d.id))
    link.download = d.title
    link.click()
  }
  return data?.length ? <p>Other documents: {data.map(d => <button type="button" key={d.id} onClick={() => get(d)}>{d.title}</button>)}</p> : null
}

const STATUSES = ['received', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected']
const SIZE = 10

// Quote a value for CSV and stop spreadsheets reading it as a formula
const cell = value => {
  const text = String(value ?? '')
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`
}

const save = (blob, name) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Applications({ hr = false, sent = false }) {
  const source = hr ? api.hr : api.applications
  const base = hr ? 'hr/applications' : 'applications'
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [job, setJob] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(source), `${base}-${version}`)
  if (!data) return <Status error={error} />

  const jobs = [...new Map(data.map(a => [a.job, a.job_title]))]
  const rows = data.filter(a => (!sent || a.shared) && (!status || a.status === status) && (!job || String(a.job) === job) &&
    `${a.full_name} ${a.email} ${a.job_title}`.toLowerCase().includes(q.toLowerCase()))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))
  const filter = set => e => { set(e.target.value); setPage(1) }

  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) }
    catch (err) { setFailed(err.message) }
  }
  const download = async a => {
    setFailed('')
    try {
      const blob = await api.downloadCv(a.id, base)
      save(blob, `CV-${a.full_name}.${await typeOf(blob)}`)
    } catch (err) { setFailed(err.message) }
  }
  const exportList = () => {
    const lines = [['Name', 'Email', 'Phone', 'Job', 'Experience', 'Status', 'Applied'],
      ...rows.map(a => [a.full_name, a.email, a.phone, a.job_title, a.experience_years, a.status, a.created_at.slice(0, 10)])]
    save(new Blob([lines.map(l => l.map(cell).join(',')).join('\n')], { type: 'text/csv' }), 'applications.csv')
  }
  const saveNotes = e => {
    e.preventDefault()
    const notes = new FormData(e.target).get('admin_notes')
    run(() => source.update(open.id, { admin_notes: notes }))
    setOpen(null)
  }

  return <>
    <PageHead title={sent ? 'Shortlist' : 'Applications'} sub={sent ? 'Candidates you have sent to employers' : 'Review candidates and move them through the pipeline'} />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card">
      <div className="filters">
        <input placeholder="Search name, email or job..." value={q} onChange={filter(setQ)} />
        <select value={job} aria-label="Job" onChange={filter(setJob)}>
          <option value="">All jobs</option>
          {jobs.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select>
        <select value={status} aria-label="Status" onChange={filter(setStatus)}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={exportList} disabled={!rows.length}>Export CSV</button>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Applicant</th><th>Job</th><th>Experience</th><th>Applied</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.slice((current - 1) * SIZE, current * SIZE).map(a => <tr key={a.id}>
          <td><div className="cell-user"><Avatar name={a.full_name} /><div>{a.full_name}<small>{a.email}</small></div></div></td>
          <td>{a.job_title}</td>
          <td>{a.experience_years} yrs</td>
          <td>{new Date(a.created_at).toLocaleDateString('en-KE')}</td>
          <td>
            <select value={a.status} aria-label={`Status of ${a.full_name}`} onChange={e => run(() => source.update(a.id, { status: e.target.value }))}>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </td>
          <td><div className="row-actions">
            <button aria-label="View" onClick={() => setOpen(a)}><i className="bi bi-eye" /></button>
            <button aria-label="Download CV" onClick={() => download(a)}><i className="bi bi-download" /></button>
            {hr
              ? <button aria-label="Send to employer" title={a.shared ? 'Already sent' : 'Send to employer'} disabled={a.shared}
                  onClick={() => run(() => api.hr.share(a.id))}><i className={`bi bi-${a.shared ? 'check2' : 'send'}`} /></button>
              : <button aria-label="Delete" onClick={() => setRemoving(a)}><i className="bi bi-trash" /></button>}
          </div></td>
        </tr>)}</tbody>
      </table></div>
      {!rows.length && <div className="empty"><i className="bi bi-inbox" />No applications match</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <Modal open={!!open} title={open?.full_name} size="xl" onClose={() => setOpen(null)}>
      {open && <form onSubmit={saveNotes}>
        <dl className="kv">
          <dt>Job</dt><dd>{open.job_title}</dd>
          <dt>Email</dt><dd>{open.email}</dd>
          <dt>Phone</dt><dd>{open.phone}</dd>
          <dt>Cover letter</dt><dd className="pre">{open.cover_letter || 'None provided'}</dd>
        </dl>
        <CvPreview key={open.id} id={open.id} name={open.full_name} base={base} />
        <Documents key={`doc-${open.id}`} id={open.id} />
        <label className="field u-mt-3">Internal notes<textarea name="admin_notes" defaultValue={open.admin_notes} /></label>
        <button className="btn u-mt-3">Save notes</button>
      </form>}
    </Modal>

    <Modal open={!!removing} title="Delete application" size="sm" onClose={() => setRemoving(null)}
      footer={<>
        <button onClick={() => setRemoving(null)}>Cancel</button>
        <button className="btn btn--danger" onClick={() => { run(() => api.applications.remove(removing.id)); setRemoving(null) }}>Delete</button>
      </>}>
      Delete the application from {removing?.full_name}? This cannot be undone.
    </Modal>
  </>
}
