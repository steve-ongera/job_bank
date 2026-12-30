// src/pages/admin/AuditLogs.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import { PageHead, Pager, Avatar } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 30   // must match AuditPager.page_size on the server
const ACTIONS = ['create', 'update', 'delete', 'login', 'logout', 'login_failed', 'code_failed', 'login_blocked',
  'account_locked', 'account_unlocked', 'account_disabled', 'account_enabled', 'sessions_revoked', 'cv_downloaded', 'report_exported']
const TONE = { create: 'success', update: 'info', delete: 'danger', login_failed: 'danger', code_failed: 'danger',
  account_locked: 'warning', login_blocked: 'warning', account_disabled: 'danger' }

const person = r => r.actor_label || 'Visitor'
const record = r => [r.target_type, r.target_label].filter(Boolean).join(': ') || '-'
const when = r => new Date(r.created_at).toLocaleString('en-KE')
const ActionBadge = ({ action }) =>
  <span className={`badge--${TONE[action] || 'neutral'}`}>{action.replace(/_/g, ' ')}</span>

export default function AuditLogs() {
  const [filters, setFilters] = useState({ q: '', action: '', from: '', to: '' })
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [selected, setSelected] = useState(null)   // log entry shown in the modal
  // filtered and paged on the server: the log grows too large to load at once
  const { data, error } = useLoad(() => api.audit({ ...filters, page }), JSON.stringify([filters, page, version]))
  const set = key => e => { setFilters({ ...filters, [key]: e.target.value }); setPage(1) }
  const close = () => setSelected(null)

  return <>
    <PageHead title="Audit logs" sub="Who did what, and when">
      <button onClick={() => setVersion(v => v + 1)}><i className="bi bi-arrow-clockwise" /> Refresh</button>
    </PageHead>

    <section className="card">
      <div className="filters">
        <input placeholder="Search person, record or IP..." value={filters.q} onChange={set('q')} />
        <select value={filters.action} onChange={set('action')} aria-label="Action">
          <option value="">All actions</option>
          {ACTIONS.map(a => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
        </select>
        <label>From <input type="date" value={filters.from} onChange={set('from')} /></label>
        <label>To <input type="date" value={filters.to} onChange={set('to')} /></label>
      </div>
      {!data ? <Status error={error} /> : <>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Time</th><th>Person</th><th>Action</th><th>Record</th><th>Changes</th><th>IP</th></tr></thead>
            <tbody>
              {data.results.map(r => <tr key={r.id}>
                <td>{when(r)}</td>
                <td><div className="cell-user"><Avatar name={person(r)} /> {person(r)}</div></td>
                <td><ActionBadge action={r.action} /></td>
                <td>{record(r)}</td>
                <td>{Object.keys(r.changes || {}).length
                  ? <button type="button" onClick={() => setSelected(r)}><i className="bi bi-eye" /> View</button>
                  : '-'}</td>
                <td>{r.ip || '-'}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        {!data.results.length && <div className="empty"><i className="bi bi-journal-text" />No entries match</div>}
        <Pager page={page} total={data.count} size={SIZE} onPage={setPage} />
      </>}
    </section>

    <Modal open={!!selected} title="Changes" size="lg" onClose={close}
      footer={<button type="button" onClick={close}>Close</button>}>
      {selected && <>
        <p><strong>{person(selected)}</strong> <ActionBadge action={selected.action} /> {record(selected)}</p>
        <p>{when(selected)}{selected.ip && ` from ${selected.ip}`}</p>
        <pre className="changes">{JSON.stringify(selected.changes, null, 2)}</pre>
      </>}
    </Modal>
  </>
}