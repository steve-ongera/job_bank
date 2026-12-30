import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Recruiters() {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(
    () => Promise.all([fetchAll(api.recruiters), fetchAll(api.jobs), fetchAll(api.assignments)]),
    `recruiters-${version}`)
  if (!data) return <Status error={error} />
  const [people, jobs, assigned] = data

  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) }
    catch (err) { setFailed(err.message) }
  }
  const submit = resource => e => {
    e.preventDefault()
    const form = e.target
    run(async () => { await resource.create(Object.fromEntries(new FormData(form))); form.reset() })
  }

  return <>
    <PageHead title="Recruiters" sub="Create recruiter accounts and assign jobs" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <form className="card filters" onSubmit={submit(api.recruiters)}>
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" autoComplete="new-password" required />
      <input name="phone" placeholder="Phone" />
      <button className="btn">Add recruiter</button>
    </form>

    <form className="card filters u-mt-3" onSubmit={submit(api.assignments)}>
      <select name="job" required defaultValue="">
        <option value="" disabled>Choose job</option>
        {jobs.filter(j => !assigned.some(a => a.job === j.id)).map(j =>
          <option key={j.id} value={j.id}>{j.title} at {j.company_name}</option>)}
      </select>
      <select name="recruiter" required defaultValue="">
        <option value="" disabled>Choose recruiter</option>
        {people.filter(p => p.is_approved).map(p => <option key={p.id} value={p.id}>{p.email}</option>)}
      </select>
      <button className="btn">Assign</button>
    </form>

    <div className="table-wrap u-mt-3"><table><tbody>
      {people.map(p => <tr key={p.id}>
        <td>{p.email}</td>
        <td>{assigned.filter(a => a.recruiter === p.id).map(a => <div key={a.id}>
          {a.job_title} <button onClick={() => run(() => api.assignments.remove(a.id))}>Unassign</button>
        </div>)}</td>
        <td><button onClick={() => run(() => api.recruiters.update(p.id, { is_approved: !p.is_approved }))}>
          {p.is_approved ? 'Disable' : 'Enable'}</button></td>
      </tr>)}
    </tbody></table></div>
  </>
}
