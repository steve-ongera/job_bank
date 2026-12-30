// One component for the dashboard, application tracking and interviews
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

const date = v => new Date(v).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' })

function Table({ head, rows }) {
  return <div className="table-wrap u-mb-3"><table>
    <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map(([id, ...cells]) => <tr key={id}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
  </table>{!rows.length && <div className="empty">Nothing here yet</div>}</div>
}

export default function Overview({ view = 'dashboard' }) {
  const { data, error } = useLoad(() => api.seeker.overview(), `seeker-${view}`)
  if (!data) return <Status error={error} />
  const applications = <Table head={['Job', 'Status', 'Applied']} rows={data.applications.map(a => [a.id, a.job, a.status, date(a.applied)])} />
  const interviews = <Table head={['Job', 'When', 'Mode', 'Venue or link']} rows={data.interviews.map(i => [i.id, i.job, date(i.when), i.mode, i.where])} />
  const titles = { dashboard: 'Dashboard', applications: 'Application tracking', interviews: 'Interviews' }

  return <>
    <PageHead title={titles[view]} sub="Your job search" />
    {view === 'dashboard' && <div className="stat-grid">{Object.entries(data.totals).map(([k, v]) =>
      <div className="stat" key={k}><span className="stat__label">{k}</span><span className="stat__value">{v}</span></div>)}</div>}
    {view !== 'interviews' && applications}
    {view !== 'applications' && interviews}
  </>
}
