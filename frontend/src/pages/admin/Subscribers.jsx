// src/pages/admin/Subscribers.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, Pager, Avatar, ConfirmDelete, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 10

export default function Subscribers() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [order, setOrder] = useState('newest')
  const [page, setPage] = useState(1)
  const [removing, setRemoving] = useState(null)
  const [notice, setNotice] = useState('')
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.subscribers), `subscribers-${version}`)
  if (!data) return <Status error={error} />

  const rows = data
    .filter(s => s.email.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => order === 'email'
      ? a.email.localeCompare(b.email)
      : new Date(b.created_at) - new Date(a.created_at))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rows.map(s => s.email).join(', '))
      setNotice(`Copied ${rows.length} email addresses`)
    } catch {
      setFailed('Could not copy to the clipboard')
    }
  }

  const exportCsv = () => {
    // Quote values and neutralise leading characters that spreadsheets read as formulas
    const safe = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`
    const csv = ['email,subscribed', ...rows.map(s => `${safe(s.email)},${safe(s.created_at.slice(0, 10))}`)].join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    link.download = 'subscribers.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const remove = async () => {
    setFailed('')
    try {
      await api.subscribers.remove(removing.id)
      setVersion(v => v + 1)
    } catch (err) {
      setFailed(err.message)
    }
    setRemoving(null)
  }

  return <>
    <PageHead title="Subscribers" sub="People signed up for job alerts">
      <button disabled={!rows.length} onClick={copy}><i className="bi bi-clipboard" /> Copy emails</button>
      <button className="btn" disabled={!rows.length} onClick={exportCsv}><i className="bi bi-download" /> Export CSV</button>
    </PageHead>
    {notice && <div className="alert--success" role="status">{notice}</div>}
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card">
      <div className="filters">
        <input placeholder="Search email..." value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
        <select value={order} onChange={e => setOrder(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="email">Email A to Z</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Subscriber</th><th>Subscribed on</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * SIZE, current * SIZE).map(s => <tr key={s.id}>
              <td><div className="cell-user"><Avatar name={s.email} /> {s.email}</div></td>
              <td>{new Date(s.created_at).toLocaleDateString('en-KE')}</td>
              <td>
                <div className="row-actions">
                  <button aria-label="Delete" onClick={() => setRemoving(s)}><i className="bi bi-trash" /></button>
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty"><i className="bi bi-bell" />No subscribers found</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <ConfirmDelete item={removing} text={`Remove ${removing?.email}?`} onCancel={() => setRemoving(null)} onConfirm={remove} />
  </>
}