import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const levels = [['certificate', 'Certificate'], ['diploma', 'Diploma'], ['degree', 'Degree'], ['masters', 'Masters or higher']]
const dates = [['start_date', 'Start date', 'date', true], ['end_date', 'End date', 'date']]

export function Section({ title, resource, fields, label, onChange }) {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(resource), `${title}-${version}`)
  if (!data) return <Status error={error} />

  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1); onChange?.() } catch (err) { setFailed(err.message) }
  }
  const submit = e => {
    e.preventDefault()
    const form = e.target
    const body = Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== ''))
    run(async () => { await resource.create(body); form.reset() })
  }

  return <section className="card u-mb-3">
    <div className="card__head"><h2 className="card__title">{title}</h2></div>
    <div className="card__body">
      {failed && <div className="alert--danger" role="alert">{failed}</div>}
      {data.map(item => <p key={item.id}>{label(item)} <button onClick={() => run(() => resource.remove(item.id))}>Remove</button></p>)}
      <form className="form-grid" onSubmit={submit}>
        {fields.map(([name, text, type, required, options]) => <label className="field" key={name}>{text}
          {options
            ? <select name={name} required={required}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            : <input name={name} type={type} required={required} />}
        </label>)}
        <button className="btn">Add</button>
      </form>
    </div>
  </section>
}

export default function Background() {
  const { data, error } = useLoad(() => api.seeker.overview(), 'seeker-licence-types')
  if (!data) return <Status error={error} />

  return <>
    <PageHead title="Education and experience" sub="Qualifications, licences and work history" />
    <Section title="Education" resource={api.seeker.education} label={i => `${i.qualification}, ${i.institution}`}
      fields={[['institution', 'Institution', 'text', true], ['qualification', 'Qualification', 'text', true], ['level', 'Level', '', true, levels], ...dates]} />
    <Section title="Work experience" resource={api.seeker.experience} label={i => `${i.role} at ${i.employer}`}
      fields={[['employer', 'Employer', 'text', true], ['role', 'Role', 'text', true], ...dates]} />
    <Section title="Licences and certificates" resource={api.seeker.licences} label={i => `${i.licence_name} ${i.number}`}
      fields={[['licence', 'Licence', '', true, data.licence_types.map(l => [l.id, l.name])], ['number', 'Number', 'text'], ['expires_on', 'Expires', 'date']]} />
  </>
}
