import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function JobSeekers() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.setup.seekers), `seekers-${version}`)
  if (!data) return <Status error={error} />
  const rows = data.filter(s => `${s.name} ${s.email} ${s.city}`.toLowerCase().includes(q.toLowerCase()))
  const toggle = async s => {
    try { await api.setup.seekers.update(s.id, { is_active: !s.is_active }); setVersion(v => v + 1) }
    catch (err) { window.alert(err.message) }
  }

  return <>
    <PageHead title="Job seekers" sub={`${data.length} registered`} />
    <div className="card filters"><input placeholder="Search name, email or city" value={q} onChange={e => setQ(e.target.value)} /></div>
    <div className="table-wrap u-mt-3"><table>
      <thead><tr><th>Name</th><th>Email</th><th>City</th><th>Joined</th><th>Action</th></tr></thead>
      <tbody>{rows.map(s => <tr key={s.id}>
        <td>{s.name}</td><td>{s.email}</td><td>{s.city}</td><td>{new Date(s.date_joined).toLocaleDateString('en-KE')}</td>
        <td><button onClick={() => toggle(s)}>{s.is_active ? 'Disable' : 'Enable'}</button></td>
      </tr>)}</tbody>
    </table></div>
  </>
}
