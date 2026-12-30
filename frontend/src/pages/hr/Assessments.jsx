import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Assessments() {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => Promise.all([fetchAll(api.tools.assessments), fetchAll(api.hr)]), `assessments-${version}`)
  if (!data) return <Status error={error} />
  const [items, applications] = data

  const submit = async e => {
    e.preventDefault()
    const form = e.target
    setFailed('')
    try { await api.tools.assessments.create(Object.fromEntries(new FormData(form))); form.reset(); setVersion(v => v + 1) }
    catch (err) { setFailed(err.message) }
  }

  return <>
    <PageHead title="Screening and assessments" sub="Private notes and scores for your candidates" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}
    <form className="card card__body form-grid" onSubmit={submit}>
      <label className="field span-2">Candidate<select name="application" required>
        {applications.map(a => <option key={a.id} value={a.id}>{a.full_name}, {a.job_title}</option>)}</select></label>
      <label className="field">Type<select name="kind"><option value="screening">Screening</option><option value="interview">Interview</option></select></label>
      <label className="field">Score (1 to 5)<input name="score" type="number" min="1" max="5" required /></label>
      <label className="field">Recommendation<select name="recommendation">
        <option value="recommend">Recommend</option><option value="hold">Hold</option><option value="reject">Do not recommend</option></select></label>
      <label className="field span-2">Comments<textarea name="comments" /></label>
      <button className="btn">Save assessment</button>
    </form>
    <div className="table-wrap u-mt-3"><table>
      <thead><tr><th>Candidate</th><th>Job</th><th>Type</th><th>Score</th><th>Recommendation</th><th>Comments</th></tr></thead>
      <tbody>{items.map(i => <tr key={i.id}><td>{i.candidate}</td><td>{i.job_title}</td><td>{i.kind}</td>
        <td>{i.score}/5</td><td>{i.recommendation}</td><td className="pre">{i.comments}</td></tr>)}</tbody>
    </table></div>
  </>
}
