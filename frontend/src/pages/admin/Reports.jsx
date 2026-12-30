// src/pages/admin/Reports.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

const TABLES = {
  applications_by_day: 'Applications by day', applications_by_status: 'Applications by status',
  jobs_by_sector: 'Jobs posted by sector', top_jobs: 'Most applied jobs', ad_performance: 'Ad performance',
}
const ICONS = {
  'Jobs posted': 'briefcase', Applications: 'file-earmark-person', 'New companies': 'building',
  'New employers': 'people', 'New subscribers': 'bell', 'Ad bookings (KES)': 'cash-stack',
}
const title = key => key.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())

export default function Reports() {
  const [range, setRange] = useState({ from: '', to: '' })
  const [tab, setTab] = useState('applications_by_day')
  const [failed, setFailed] = useState('')
  const params = Object.fromEntries(Object.entries(range).filter(([, v]) => v))
  const { data, error } = useLoad(() => api.reports(params), JSON.stringify(range))

  async function download() {
    setFailed('')
    try {
      const url = URL.createObjectURL(await api.exportReport({ ...params, export: tab }))
      Object.assign(document.createElement('a'), { href: url, download: `${tab}.csv` }).click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setFailed(err.message)
    }
  }

  const rows = data?.tables[tab] || []
  const days = data?.tables.applications_by_day.slice(-14) || []
  const peak = Math.max(1, ...days.map(d => d.applications))
  const statuses = data?.tables.applications_by_status || []
  const total = statuses.reduce((sum, s) => sum + s.total, 0)

  return <>
    <PageHead title="Reports" sub={data ? `${data.from} to ${data.to}` : 'Last 30 days'}>
      <button disabled={!rows.length} onClick={download}><i className="bi bi-download" /> Download CSV</button>
    </PageHead>

    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card section-card">
      <div className="filters">
        <label>From <input type="date" value={range.from} onChange={e => setRange({ ...range, from: e.target.value })} /></label>
        <label>To <input type="date" value={range.to} onChange={e => setRange({ ...range, to: e.target.value })} /></label>
      </div>
    </section>

    {!data ? <Status error={error} /> : <>
      <div className="stat-grid">
        {Object.entries(data.summary).map(([label, value]) =>
          <div key={label} className="stat">
            <span className="stat__label">{label}</span>
            <span className="stat__icon"><i className={`bi bi-${ICONS[label] || 'bar-chart'}`} /></span>
            <span className="stat__value">{value.toLocaleString()}</span>
          </div>)}
      </div>

      <div className="charts">
        <section className="card">
          <div className="card__head"><h2 className="card__title">Applications, last 14 active days</h2></div>
          <div className="card__body">
            {days.length ? <div className="bars">{days.map(d => <div key={d.date} title={`${d.date}: ${d.applications}`}>
              <strong>{d.applications}</strong>
              <span style={{ height: `${75 * d.applications / peak}%` }} />
              <small>{d.date.slice(5)}</small>
            </div>)}</div> : <div className="empty"><i className="bi bi-bar-chart" />No applications in this period</div>}
          </div>
        </section>
        <section className="card">
          <div className="card__head"><h2 className="card__title">By status</h2></div>
          <div className="card__body">
            {statuses.map(s => <div className="meter" key={s.status}>
              <p><span className="cap">{s.status}</span><strong>{s.total}</strong></p>
              <div className="progress"><span style={{ width: `${100 * s.total / total}%` }} /></div>
            </div>)}
            {!statuses.length && <div className="empty"><i className="bi bi-pie-chart" />Nothing yet</div>}
          </div>
        </section>
      </div>

      <div className="tabs">
        {Object.entries(TABLES).map(([key, label]) =>
          <button key={key} className={tab === key ? 'is-active' : ''} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      <section className="card">
        <div className="table-wrap">
          {!!rows.length && <table>
            <thead><tr>{Object.keys(rows[0]).map(k => <th key={k}>{title(k)}</th>)}</tr></thead>
            <tbody>{rows.map((row, i) => <tr key={i}>{Object.entries(row).map(([k, v]) => <td key={k}>{String(v)}</td>)}</tr>)}</tbody>
          </table>}
        </div>
        {!rows.length && <div className="empty"><i className="bi bi-table" />No data for this period</div>}
      </section>
    </>}
  </>
}
