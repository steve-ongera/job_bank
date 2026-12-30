// src/pages/admin/Users.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import { PageHead, Pager, Avatar, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 10
const TABS = [
  ['All', () => true],
  ['Admins', u => u.role === 'admin' || u.role === 'superuser'],
  ['Employers', u => u.role === 'employer'],
  ['Locked', u => u.locked],
  ['Disabled', u => !u.is_active],
]
const ACTIONS = {
  disable: ['Disable account', u => `${u.username} will be logged out and unable to sign in.`],
  enable: ['Enable account', u => `${u.username} will be able to sign in again.`],
  unlock: ['Unlock account', u => `Clear the failed attempts for ${u.username}?`],
  logout: ['End sessions', u => `${u.username} will have to sign in again.`],
}

export default function Users() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState('All')
  const [page, setPage] = useState(1)
  const [chosen, setChosen] = useState(null)   // { user, action }
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.users), `users-${version}`)
  if (!data) return <Status error={error} />

  const match = TABS.find(([label]) => label === tab)[1]
  const rows = data.filter(u => match(u) && `${u.username} ${u.email}`.toLowerCase().includes(q.toLowerCase()))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))

  const confirm = async () => {
    setBusy(true)
    setFailed('')
    try {
      await api.users.act(chosen.user.id, chosen.action)
      setVersion(v => v + 1)
    } catch (err) {
      setFailed(err.message)
    }
    setBusy(false)
    setChosen(null)
  }

  const button = (user, action, icon) =>
    <button aria-label={ACTIONS[action][0]} title={ACTIONS[action][0]} onClick={() => setChosen({ user, action })}>
      <i className={`bi bi-${icon}`} />
    </button>

  return <>
    <PageHead title="Accounts" sub="Disable, unlock and sign out users">
      <button onClick={() => setVersion(v => v + 1)}><i className="bi bi-arrow-clockwise" /> Refresh</button>
    </PageHead>

    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <div className="tabs">
      {TABS.map(([label]) =>
        <button key={label} className={tab === label ? 'is-active' : ''} onClick={() => { setTab(label); setPage(1) }}>{label}</button>)}
    </div>

    <section className="card">
      <div className="filters">
        <input placeholder="Search email or username..." value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>User</th><th>Role</th><th>Last login</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * SIZE, current * SIZE).map(u => <tr key={u.id}>
              <td><div className="cell-user"><Avatar name={u.username} /> {u.username}</div></td>
              <td className="cap">{u.role}</td>
              <td>{u.last_login ? new Date(u.last_login).toLocaleString('en-KE') : 'Never'}</td>
              <td>
                <span className={!u.is_active ? 'badge--danger' : u.locked ? 'badge--warning' : 'badge--success'}>
                  {!u.is_active ? 'Disabled' : u.locked ? 'Locked' : 'Active'}
                </span>
              </td>
              <td>
                <div className="row-actions">
                  {u.is_active ? button(u, 'disable', 'person-x') : button(u, 'enable', 'person-check')}
                  {u.locked && button(u, 'unlock', 'unlock')}
                  {button(u, 'logout', 'box-arrow-right')}
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty"><i className="bi bi-people" />No accounts match</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <Modal open={!!chosen} title={chosen ? ACTIONS[chosen.action][0] : ''} size="sm" onClose={() => setChosen(null)}
      footer={<>
        <button onClick={() => setChosen(null)}>Cancel</button>
        <button className="btn" disabled={busy} onClick={confirm}>{busy ? 'Saving…' : 'Confirm'}</button>
      </>}>
      {chosen && ACTIONS[chosen.action][1](chosen.user)}
    </Modal>
  </>
}
