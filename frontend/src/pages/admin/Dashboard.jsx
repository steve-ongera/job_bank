// src/pages/admin/Dashboard.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, Stat, Avatar, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const CARDS = {
  'Jobs': ['briefcase', 'primary'],
  'Live jobs': ['broadcast', 'success'],
  'Companies': ['building', 'info'],
  'Applications': ['file-earmark-person', 'warning'],
  'Unhandled messages': ['envelope-exclamation', 'danger'],
}
// The five stats shown on the dashboard, in display order
const SHOWN = Object.keys(CARDS)
const COLORS = { aviation: '#3d4fef', marine: '#17a05d' }

const load = async () => {
  const [stats, jobs, applications] = await Promise.all([api.stats(), fetchAll(api.jobs), fetchAll(api.applications)])
  return { stats, jobs, applications }
}

const countBy = (rows, key) => rows.reduce((all, row) => ({ ...all, [row[key]]: (all[row[key]] || 0) + 1 }), {})

const lastMonths = rows => Array.from({ length: 6 }, (_, i) => {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - 5 + i)
  const count = rows.filter(r => {
    const c = new Date(r.created_at)
    return c.getMonth() === d.getMonth() && c.getFullYear() === d.getFullYear()
  }).length
  return { label: d.toLocaleString('en', { month: 'short' }), count }
})

export default function Dashboard() {
  const [version, setVersion] = useState(0)
  const { data, error } = useLoad(load, `dashboard-${version}`)
  if (!data) return <Status error={error} />

  const { stats, jobs, applications } = data
  const months = lastMonths(applications)
  const peak = Math.max(1, ...months.map(m => m.count))
  const sectors = countBy(jobs, 'sector')
  const aviation = jobs.length ? ((sectors.aviation || 0) / jobs.length) * 100 : 0
  const fields = Object.entries(countBy(jobs, 'field')).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const statuses = Object.entries(countBy(applications, 'status'))

  return <>
    <PageHead title="Overview" sub="What is happening across AeroMarine">
      <button onClick={() => setVersion(v => v + 1)}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      <Link className="btn" to="/admin/jobs"><i className="bi bi-plus-lg" /> Manage jobs</Link>
    </PageHead>

    <div className="stat-grid">
      {SHOWN.filter(label => label in stats).map(label =>
        <Stat key={label} label={label} value={stats[label]} icon={CARDS[label][0]} tone={CARDS[label][1]} />)}
    </div>

    <div className="charts">
      <section className="card">
        <div className="card__head"><h2 className="card__title"><i className="bi bi-graph-up" /> Applications, last 6 months</h2></div>
        <div className="card__body bars">
          {months.map(m => <div key={m.label}>
            <b>{m.count}</b>
            <span style={{ height: `${(m.count / peak) * 80}%` }} />
            <small>{m.label}</small>
          </div>)}
        </div>
      </section>
      <section className="card">
        <div className="card__head"><h2 className="card__title"><i className="bi bi-pie-chart" /> Jobs by sector</h2></div>
        <div className="card__body">
          <div className="donut" style={{ background: `conic-gradient(${COLORS.aviation} ${aviation}%, ${COLORS.marine} 0)` }}>
            <div>{jobs.length}<small>jobs</small></div>
          </div>
          {Object.keys(COLORS).map(s => <p className="u-flex u-between" key={s}>
            <span><i className="bi bi-circle-fill" style={{ color: COLORS[s] }} /> {s}</span><b>{sectors[s] || 0}</b>
          </p>)}
        </div>
      </section>
    </div>

    <div className="charts">
      <section className="card">
        <div className="card__head"><h2 className="card__title">Recent applications</h2><Link to="/admin/applications">View all</Link></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Applicant</th><th>Job</th><th>Status</th></tr></thead>
          <tbody>{applications.slice(0, 6).map(a => <tr key={a.id}>
            <td><div className="cell-user"><Avatar name={a.full_name} /> {a.full_name}</div></td>
            <td>{a.job_title}</td>
            <td><span className="badge--info">{a.status}</span></td>
          </tr>)}</tbody>
        </table></div>
        {!applications.length && <div className="empty"><i className="bi bi-inbox" />No applications yet</div>}
      </section>
      <section className="card">
        <div className="card__head"><h2 className="card__title">Top fields and pipeline</h2></div>
        <div className="card__body">
          {fields.map(([name, n]) => <div className="meter" key={name}>
            <p><span>{name}</span><b>{n}</b></p>
            <div className="progress"><span style={{ width: `${(n / jobs.length) * 100}%` }} /></div>
          </div>)}
          {statuses.map(([name, n]) => <p className="u-flex u-between" key={name}><span className="badge--neutral">{name}</span><b>{n}</b></p>)}
        </div>
      </section>
    </div>
  </>
}