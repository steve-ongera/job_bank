// src/pages/hr/Reports.jsx
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Reports() {
  const { data, error } = useLoad(() => api.hr.reports(), 'hr-reports')
  if (!data) return <Status error={error} />
  const max = Math.max(1, ...Object.values(data.by_status))

  const exportCsv = () => {
    const quote = v => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`
    const rows = [['Job', 'Applications', 'Sent', 'Hired'], ...data.by_job.map(j => [j.job, j.total, j.sent, j.hired])]
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([rows.map(r => r.map(quote).join(',')).join('\n')], { type: 'text/csv' }))
    link.download = 'recruitment-report.csv'
    link.click()
  }

  return <>
    <PageHead title="Reports" sub="Pipeline and results for your jobs" />
    <section className="card">
      <div className="card__head"><h2 className="card__title">Candidates by stage</h2></div>
      <div className="card__body">{Object.entries(data.by_status).map(([label, value]) => <div className="meter" key={label}>
        <p><span>{label}</span><strong>{value}</strong></p>
        <div className="progress"><span style={{ width: `${(value / max) * 100}%` }} /></div>
      </div>)}</div>
    </section>
    <section className="card u-mt-3">
      <div className="card__head"><h2 className="card__title">Results by job</h2><button onClick={exportCsv}>Export CSV</button></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Job</th><th>Applications</th><th>Sent to employer</th><th>Hired</th></tr></thead>
        <tbody>{data.by_job.map(j => <tr key={j.id}><td>{j.job}</td><td>{j.total}</td><td>{j.sent}</td><td>{j.hired}</td></tr>)}</tbody>
      </table></div>
    </section>
  </>
}
