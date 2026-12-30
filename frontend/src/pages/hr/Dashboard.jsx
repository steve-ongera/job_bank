// src/pages/hr/Dashboard.jsx
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Dashboard() {
  const { data, error } = useLoad(() => api.hr.reports(), 'hr-dashboard')
  if (!data) return <Status error={error} />

  return <>
    <PageHead title="Dashboard" sub="Your recruitment work at a glance" />
    <div className="stat-grid">
      {Object.entries(data.totals).map(([label, value]) => <div className="stat" key={label}>
        <span className="stat__label">{label}</span>
        <span className="stat__value">{value}</span>
      </div>)}
    </div>
    <section className="card">
      <div className="card__head"><h2 className="card__title">Next interviews</h2></div>
      <div className="table-wrap"><table><tbody>
        {data.upcoming.map(i => <tr key={i.id}>
          <td>{i.candidate}</td><td>{i.job_title}</td><td>{new Date(i.scheduled_at).toLocaleString('en-KE')}</td>
        </tr>)}
      </tbody></table></div>
      {!data.upcoming.length && <div className="empty">No interviews scheduled</div>}
    </section>
  </>
}
