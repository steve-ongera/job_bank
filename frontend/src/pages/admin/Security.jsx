// src/pages/admin/Security.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

const CARDS = {
  'Failed logins (24h)': ['x-octagon', 'danger'],
  'Successful logins (24h)': ['check-circle', 'success'],
  'Locked now': ['lock', 'warning'],
  'Disabled accounts': ['person-x', 'neutral'],
}
const when = value => new Date(value).toLocaleString('en-KE')

export default function Security() {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => api.security(), `security-${version}`)
  if (!data) return <Status error={error} />

  const unlock = async identifier => {
    setFailed('')
    try {
      await api.unlock(identifier)
      setVersion(v => v + 1)
    } catch (err) {
      setFailed(err.message)
    }
  }

  return <>
    <PageHead title="Security monitoring" sub="Sign-in activity and account protection">
      <button onClick={() => setVersion(v => v + 1)}><i className="bi bi-arrow-clockwise" /> Refresh</button>
    </PageHead>

    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <div className="stat-grid">
      {Object.entries(data.cards).map(([label, value]) =>
        <div key={label} className={`stat stat--${CARDS[label]?.[1] || 'primary'}`}>
          <span className="stat__label">{label}</span>
          <span className="stat__icon"><i className={`bi bi-${CARDS[label]?.[0] || 'shield'}`} /></span>
          <span className="stat__value">{value.toLocaleString()}</span>
        </div>)}
    </div>

    <div className="charts">
      <section className="card">
        <div className="card__head"><h2 className="card__title">Locked accounts</h2></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Account</th><th>Attempts</th><th>Locked until</th><th>Actions</th></tr></thead>
            <tbody>
              {data.locked.map(l => <tr key={l.identifier}>
                <td>{l.identifier}</td>
                <td>{l.failures}</td>
                <td>{when(l.locked_until)}</td>
                <td><div className="row-actions">
                  <button aria-label="Unlock" title="Unlock" onClick={() => unlock(l.identifier)}><i className="bi bi-unlock" /></button>
                </div></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        {!data.locked.length && <div className="empty"><i className="bi bi-shield-check" />No accounts are locked</div>}
      </section>

      <section className="card">
        <div className="card__head"><h2 className="card__title">Most failures by IP (24h)</h2></div>
        <div className="card__body">
          {data.top_ips.map(row => <div className="meter" key={row.ip}>
            <p><span>{row.ip}</span><strong>{row.total}</strong></p>
            <div className="progress progress--danger"><span style={{ width: `${100 * row.total / data.top_ips[0].total}%` }} /></div>
          </div>)}
          {!data.top_ips.length && <div className="empty"><i className="bi bi-globe" />No failed attempts</div>}
        </div>
      </section>
    </div>

    <section className="card">
      <div className="card__head"><h2 className="card__title">Recent security events</h2></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Time</th><th>Event</th><th>Account</th><th>By</th><th>IP</th></tr></thead>
          <tbody>
            {data.events.map(e => <tr key={e.id}>
              <td>{when(e.created_at)}</td>
              <td><span className={/failed|locked$|blocked|disabled/.test(e.action) ? 'badge--danger' : 'badge--info'}>{e.action.replace(/_/g, ' ')}</span></td>
              <td>{e.target_label || '-'}</td>
              <td>{e.actor_label || 'Visitor'}</td>
              <td>{e.ip || '-'}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!data.events.length && <div className="empty"><i className="bi bi-shield" />No security events yet</div>}
    </section>
  </>
}
