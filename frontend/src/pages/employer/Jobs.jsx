// src/pages/employer/Jobs.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import ResourceForm from '../../components/ResourceForm.jsx'
import { PageHead, Pager, ConfirmDelete, fetchAll } from '../../components/ui.jsx'
import { FIELDS } from '../../config/adminFields'
import { api } from '../../services/api'

const SIZE = 10
const fields = FIELDS.jobs.filter(([name]) => !['company', 'featured'].includes(name))

export default function Jobs() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [sector, setSector] = useState('')
  const [live, setLive] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.employer.jobs), `employer-jobs-${version}`)
  const { data: company } = useLoad(api.employer.company, 'my-company')
  if (!data) return <Status error={error} />

  const rows = data.filter(j =>
    (!sector || j.sector === sector) &&
    (!live || String(j.is_active) === live) &&
    `${j.title} ${j.field} ${j.location}`.toLowerCase().includes(q.toLowerCase()))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))
  const reload = () => setVersion(v => v + 1)
  const search = value => {
    setQ(value)
    setPage(1)
  }

  const remove = async () => {
    setFailed('')
    try {
      await api.employer.jobs.remove(removing.slug)
      reload()
    } catch (err) {
      setFailed(err.message)
    }
    setRemoving(null)
  }

  return <>
    <PageHead title="My jobs" home="/employer" sub={company ? `Posting as ${company.name}` : 'Post and manage your openings'}>
      <button onClick={reload}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      <button className="btn" onClick={() => setEditing({})}><i className="bi bi-plus-lg" /> Add job</button>
    </PageHead>
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card">
      <div className="filters">
        <input placeholder="Search jobs..." value={q} onChange={e => search(e.target.value)} />
        <select value={sector} onChange={e => { setSector(e.target.value); setPage(1) }}>
          <option value="">All sectors</option>
          <option value="aviation">Aviation</option>
          <option value="marine">Marine</option>
        </select>
        <select value={live} onChange={e => { setLive(e.target.value); setPage(1) }}>
          <option value="">Any status</option>
          <option value="true">Live</option>
          <option value="false">Hidden</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Title</th><th>Field</th><th>Location</th><th>Deadline</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * SIZE, current * SIZE).map(row => <tr key={row.id}>
              <td><b>{row.title}</b><small>{row.job_type}</small></td>
              <td>{row.field}</td>
              <td><i className="bi bi-geo-alt" /> {row.location}</td>
              <td>{row.deadline ? new Date(row.deadline).toLocaleDateString('en-KE') : '-'}</td>
              <td><span className={row.is_active ? 'badge--success' : 'badge--neutral'}>{row.is_active ? 'Live' : 'Hidden'}</span></td>
              <td>
                <div className="row-actions">
                  {row.is_active && <Link className="portal__icon" aria-label="View on website" to={`/jobs/${row.slug}`}>
                    <i className="bi bi-eye" />
                  </Link>}
                  <button aria-label="Edit" onClick={() => setEditing(row)}>
                    <i className="bi bi-pencil" />
                  </button>
                  <button aria-label="Delete" onClick={() => setRemoving(row)}>
                    <i className="bi bi-trash" />
                  </button>
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty"><i className="bi bi-inbox" />Nothing to show</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <ResourceForm
      type="jobs"
      resource={api.employer.jobs}
      fields={fields}
      item={editing}
      note={company && `Company: ${company.name}`}
      onClose={() => setEditing(null)}
      onSaved={() => { setEditing(null); reload() }}
    />
    <ConfirmDelete item={removing} text={`Delete ${removing?.title}?`} onCancel={() => setRemoving(null)} onConfirm={remove} />
  </>
}