// src/pages/admin/Applications.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import { PageHead, Pager, Avatar, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const STATUSES = ['received', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected']
const SIZE = 10

export default function Applications() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.applications), `applications-${version}`)
  if (!data) return <Status error={error} />

  const rows = data.filter(a => (!status || a.status === status) &&
    `${a.full_name} ${a.email} ${a.job_title}`.toLowerCase().includes(q.toLowerCase()))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))

  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) }
    catch (err) { setFailed(err.message) }
  }
  const download = async a => {
    setFailed('')
    try {
      const url = URL.createObjectURL(await api.downloadCv(a.id))
      const link = document.createElement('a')
      link.href = url
      link.download = `CV-${a.full_name}`
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) { setFailed(err.message) }
  }
  const saveNotes = e => {
    e.preventDefault()
    const notes = new FormData(e.target).get('admin_notes')
    run(() => api.applications.update(open.id, { admin_notes: notes }))
    setOpen(null)
  }

  return <>
    <PageHead title="Applications" sub="Review candidates and move them through the pipeline" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card">
      <div className="filters">
        <input placeholder="Search name, email or job..." value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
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
            <select value={a.status} aria-label={`Status of ${a.full_name}`} onChange={e => run(() => api.applications.update(a.id, { status: e.target.value }))}>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </td>
          <td><div className="row-actions">
            <button aria-label="View" onClick={() => setOpen(a)}><i className="bi bi-eye" /></button>
            <button aria-label="Download CV" onClick={() => download(a)}><i className="bi bi-download" /></button>
            <button aria-label="Delete" onClick={() => setRemoving(a)}><i className="bi bi-trash" /></button>
          </div></td>
        </tr>)}</tbody>
      </table></div>
      {!rows.length && <div className="empty"><i className="bi bi-inbox" />No applications match</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <Modal open={!!open} title={open?.full_name} size="lg" onClose={() => setOpen(null)}>
      {open && <form onSubmit={saveNotes}>
        <dl className="kv">
          <dt>Job</dt><dd>{open.job_title}</dd>
          <dt>Email</dt><dd>{open.email}</dd>
          <dt>Phone</dt><dd>{open.phone}</dd>
          <dt>Cover letter</dt><dd className="pre">{open.cover_letter || 'None provided'}</dd>
        </dl>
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