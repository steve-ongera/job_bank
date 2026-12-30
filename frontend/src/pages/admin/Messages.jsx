// src/pages/admin/Messages.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import { PageHead, Pager, Avatar, ConfirmDelete, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 10

export default function Messages() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.messages), `messages-${version}`)
  if (!data) return <Status error={error} />

  const rows = data.filter(m =>
    (!filter || String(m.is_handled) === filter) &&
    `${m.name} ${m.email} ${m.subject} ${m.message}`.toLowerCase().includes(q.toLowerCase()))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))

  const run = async task => {
    setFailed('')
    try {
      await task()
      setVersion(v => v + 1)
    } catch (err) {
      setFailed(err.message)
    }
  }
  const toggle = m => run(() => api.messages.update(m.id, { is_handled: !m.is_handled }))

  return <>
    <PageHead title="Messages" sub="Enquiries from the contact page">
      <button onClick={() => setVersion(v => v + 1)}><i className="bi bi-arrow-clockwise" /> Refresh</button>
    </PageHead>
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <div className="tabs">
      {[['', 'All'], ['false', 'Unhandled'], ['true', 'Handled']].map(([value, text]) =>
        <button key={text} className={filter === value ? 'is-active' : ''} onClick={() => { setFilter(value); setPage(1) }}>
          {text}
        </button>)}
    </div>

    <section className="card">
      <div className="filters">
        <input placeholder="Search messages..." value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Sender</th><th>Subject</th><th>Received</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * SIZE, current * SIZE).map(m => <tr key={m.id}>
              <td><div className="cell-user"><Avatar name={m.name} /><div>{m.name}<small>{m.email}</small></div></div></td>
              <td>{m.subject}</td>
              <td>{new Date(m.created_at).toLocaleDateString('en-KE')}</td>
              <td><span className={m.is_handled ? 'badge--success' : 'badge--warning'}>{m.is_handled ? 'Handled' : 'Unhandled'}</span></td>
              <td>
                <div className="row-actions">
                  <button aria-label="Read" onClick={() => setOpen(m)}><i className="bi bi-eye" /></button>
                  <button aria-label={m.is_handled ? 'Mark unhandled' : 'Mark handled'} onClick={() => toggle(m)}>
                    <i className={`bi bi-${m.is_handled ? 'arrow-counterclockwise' : 'check-lg'}`} />
                  </button>
                  <button aria-label="Delete" onClick={() => setRemoving(m)}><i className="bi bi-trash" /></button>
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty"><i className="bi bi-envelope" />No messages here</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <Modal open={!!open} title={open?.subject} onClose={() => setOpen(null)}
      footer={open && <a className="btn" href={`mailto:${open.email}?subject=Re: ${encodeURIComponent(open.subject)}`}>Reply by email</a>}>
      {open && <>
        <p><b>{open.name}</b> ({open.email})</p>
        <p className="pre">{open.message}</p>
      </>}
    </Modal>
    <ConfirmDelete
      item={removing}
      text={`Delete the message from ${removing?.name}?`}
      onCancel={() => setRemoving(null)}
      onConfirm={() => { run(() => api.messages.remove(removing.id)); setRemoving(null) }}
    />
  </>
}