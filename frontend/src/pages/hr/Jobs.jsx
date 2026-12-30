// src/pages/hr/Jobs.jsx
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Jobs() {
  const { data, error } = useLoad(() => fetchAll(api.hr.jobs), 'hr-jobs')
  if (!data) return <Status error={error} />

  return <>
    <PageHead title="My jobs" sub="Jobs assigned to you" />
    <div className="table-wrap"><table>
      <thead><tr><th>Job</th><th>Company</th><th>Location</th><th>Deadline</th><th>Vacancies</th><th>State</th></tr></thead>
      <tbody>{data.map(j => <tr key={j.id}>
        <td>{j.title}</td><td>{j.company_name}</td><td>{j.location}</td>
        <td>{j.deadline || 'None'}</td><td>{j.vacancies}</td><td>{j.is_active ? 'Live' : 'Closed'}</td>
      </tr>)}</tbody>
    </table></div>
    {!data.length && <div className="empty">No jobs assigned yet</div>}
  </>
}
