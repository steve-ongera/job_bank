// src/pages/admin/Employers.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import { PageHead, Pager, Avatar, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 10

export default function Employers() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [chosen, setChosen] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.employers), `employers-${version}`)
  if (!data) return <Status error={error} />

  const rows = data.filter(e =>
    (!filter || String(e.is_approved) === filter) &&
    `${e.company_name} ${e.email} ${e.phone}`.toLowerCase().includes(q.toLowerCase()))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))

  const confirm = async () => {
    setBusy(true)
    setFailed('')
    try {
      await api.employers.update(chosen.id, { is_approved: !chosen.is_approved })
      setVersion(v => v + 1)
    } catch (err) {
      setFailed(err.message)
    }
    setBusy(false)
    setChosen(null)
  }

  return <>
    <PageHead title="Employers" sub="Approve the companies that can post jobs">
      <button onClick={() => setVersion(v => v + 1)}><i className="bi bi-arrow-clockwise" /> Refresh</button>
    </PageHead>

    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <div className="tabs">
      {[['', 'All'], ['true', 'Approved'], ['false', 'Waiting']].map(([value, label]) =>
        <button
          key={label}
          className={filter === value ? 'is-active' : ''}
          onClick={() => { setFilter(value); setPage(1) }}
        >
          {label}
        </button>)}
    </div>

    <section className="card">
      <div className="filters">
        <input placeholder="Search company, email or phone..." value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Company</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * SIZE, current * SIZE).map(e => <tr key={e.id}>
              <td><div className="cell-user"><Avatar name={e.company_name} /> {e.company_name}</div></td>
              <td><a href={`mailto:${e.email}`}>{e.email}</a></td>
              <td>{e.phone || '-'}</td>
              <td>
                <span className={e.is_approved ? 'badge--success' : 'badge--warning'}>
                  <i className={`bi bi-${e.is_approved ? 'check-circle' : 'clock'}`} />
                  {e.is_approved ? 'Approved' : 'Waiting'}
                </span>
              </td>
              <td>
                <div className="row-actions">
                  <button aria-label={e.is_approved ? 'Revoke approval' : 'Approve'} title={e.is_approved ? 'Revoke approval' : 'Approve'} onClick={() => setChosen(e)}>
                    <i className={`bi bi-${e.is_approved ? 'x-lg' : 'check-lg'}`} />
                  </button>
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty"><i className="bi bi-building" />No employers match</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <Modal open={!!chosen} title={chosen?.is_approved ? 'Revoke approval' : 'Approve employer'} size="sm" onClose={() => setChosen(null)}
      footer={<>
        <button onClick={() => setChosen(null)}>Cancel</button>
        <button className="btn" disabled={busy} onClick={confirm}>{busy ? 'Saving…' : 'Confirm'}</button>
      </>}>
      {chosen?.is_approved
        ? `${chosen.company_name} will no longer be able to use the employer portal.`
        : `${chosen?.company_name} will be able to sign in and post jobs.`}
    </Modal>
  </>
}