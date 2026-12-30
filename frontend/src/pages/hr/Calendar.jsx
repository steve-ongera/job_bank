import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Calendar() {
  const { data, error } = useLoad(() => api.tools.calendar(), 'calendar')
  if (!data) return <Status error={error} />

  return <>
    <PageHead title="Recruitment calendar" sub="Interviews, task due dates and job deadlines" />
    <div className="table-wrap"><table>
      <thead><tr><th>Date</th><th>Type</th><th>Details</th></tr></thead>
      <tbody>{data.map((e, i) => <tr key={i}>
        <td>{new Date(e.date).toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</td>
        <td>{e.kind}</td><td>{e.title}</td></tr>)}</tbody>
    </table>{!data.length && <div className="empty">Nothing scheduled</div>}</div>
  </>
}
