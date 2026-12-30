import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Insights({ archived = false }) {
  const { data, error } = useLoad(() => Promise.all([fetchAll(api.employer.jobs), fetchAll(api.employer.applications)]), `insights-${archived}`)
  if (!data) return <Status error={error} />
  const [jobs, applications] = data
  const today = new Date().toLocaleDateString('en-CA')
  const rows = archived ? jobs.filter(j => !j.is_active || (j.deadline && j.deadline < today)) : jobs

  return <>
    <PageHead title={archived ? 'Archived jobs' : 'Job performance'} sub={archived ? 'Closed or expired vacancies' : 'Views and applications per job'} />
    <div className="table-wrap"><table>
      <thead><tr><th>Job</th><th>Deadline</th><th>Views</th><th>Applications</th><th>Hired</th></tr></thead>
      <tbody>{rows.map(j => {
        const mine = applications.filter(a => a.job === j.id)
        return <tr key={j.id}><td>{j.title}</td><td>{j.deadline || 'None'}</td><td>{j.views}</td>
          <td>{mine.length}</td><td>{mine.filter(a => a.status === 'hired').length}</td></tr>
      })}</tbody>
    </table>{!rows.length && <div className="empty">Nothing here yet</div>}</div>
  </>
}
