// src/pages/employer/Jobs.jsx: list, add and edit on the page (no pop-ups)
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const same = list => list.map(v => [v, v])
const SELECTS = {
  sector: [['aviation', 'Aviation'], ['marine', 'Marine']],
  job_type: same(['Full time', 'Part time', 'Contract', 'Internship', 'Rotation']),
  experience_level: [['entry', 'Entry level'], ['mid', 'Mid level'], ['senior', 'Senior'], ['command', 'Captain / Chief']],
  education_level: [['', 'Not specified'], ['certificate', 'Certificate'], ['diploma', 'Diploma'], ['degree', 'Degree'], ['masters', 'Masters or higher']],
}
const KINDS = { short: 'Short answer', long: 'Long answer', yesno: 'Yes or no', choice: 'Pick one', number: 'Number' }
const NEW = { title: '', sector: 'aviation', field: '', location: '', job_type: 'Full time', experience_level: 'mid', min_experience_years: 0,
  education_level: '', vacancies: 1, salary_min: '', salary_max: '', currency: 'KES', deadline: '', apply_url: '', description: '',
  responsibilities: '', requirements: '', benefits: '', is_active: true }

function JobForm({ job, onClose, onSaved }) {
  const [form, setForm] = useState(() => Object.fromEntries(Object.entries(NEW).map(([k, v]) => [k, job?.[k] ?? v])))
  const [slug, setSlug] = useState(job?.slug)
  const [questions, setQuestions] = useState(job ? null : [])
  const [failed, setFailed] = useState('')
  const [busy, setBusy] = useState(false)
  const { error } = useLoad(async () => {
    if (job) setQuestions((await api.questions.get(job.slug)).map(q => ({ ...q, options: q.options.join(', ') })))
    return true
  }, `job-form-${job?.slug || 'new'}`)
  if (!questions) return <Status error={error} />

  const set = name => e => setForm({ ...form, [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const change = (i, key, value) => setQuestions(questions.map((q, n) => n === i ? { ...q, [key]: value } : q))
  const save = async e => {
    e.preventDefault()
    const list = questions.map(q => ({ ...q, options: q.options.split(',').map(o => o.trim()).filter(Boolean) }))
    if (list.some(q => q.kind === 'choice' && q.options.length < 2)) return setFailed('A "Pick one" question needs at least two options, separated by commas.')
    setBusy(true); setFailed('')
    const body = { ...form, salary_min: form.salary_min || null, salary_max: form.salary_max || null, deadline: form.deadline || null }
    try {
      const saved = slug ? await api.employer.jobs.update(slug, body) : await api.employer.jobs.create(body)
      setSlug(saved.slug)      // if the questions fail, saving again updates this job instead of adding a second one
      await api.questions.save(saved.slug, list)
      onSaved()
    } catch (err) { setFailed(err.message); setBusy(false) }
  }

  const input = (name, label, type = 'text', required = false) => <label className="field">{label}{required && ' *'}
    <input type={type} required={required} min={type === 'number' ? 0 : undefined} value={form[name]} onChange={set(name)} /></label>
  const select = (name, label) => <label className="field">{label}<select value={form[name]} onChange={set(name)}>
    {SELECTS[name].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  const area = (name, label, required = false) => <label className="field span-2">{label}{required && ' *'}
    <textarea rows={4} required={required} value={form[name]} onChange={set(name)} /></label>

  return <form onSubmit={save}>
    <PageHead title={job ? 'Edit job' : 'Add job'} sub="Fields marked * are required" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}
    <section className="card card__body form-grid u-mb-3">
      {input('title', 'Job title', 'text', true)}{input('field', 'Job field', 'text', true)}
      {select('sector', 'Sector')}{input('location', 'Location', 'text', true)}
      {select('job_type', 'Job type')}{select('experience_level', 'Experience level')}
      {input('min_experience_years', 'Minimum years of experience', 'number')}{select('education_level', 'Education')}
      {input('vacancies', 'Vacancies', 'number', true)}{input('deadline', 'Application deadline', 'date')}
      {input('salary_min', 'Minimum salary', 'number')}{input('salary_max', 'Maximum salary', 'number')}
      {input('currency', 'Currency', 'text', true)}{input('apply_url', 'Company application link', 'url')}
      {area('description', 'Description', true)}{area('responsibilities', 'Responsibilities')}
      {area('requirements', 'Requirements')}{area('benefits', 'Benefits')}
      <label className="row span-2"><input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Job is live</label>
    </section>

    <section className="card u-mb-3">
      <div className="card__head"><h2 className="card__title">Application questions (optional)</h2></div>
      <div className="card__body">
        {questions.map((q, i) => <div className="box form-grid u-mb-3" key={i}>
          <label className="field span-2">Question {i + 1}<input required maxLength={300} value={q.text} onChange={e => change(i, 'text', e.target.value)} /></label>
          <label className="field">Answer type<select value={q.kind} onChange={e => change(i, 'kind', e.target.value)}>
            {Object.entries(KINDS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          {q.kind === 'choice' && <label className="field">Options, separated by commas<input required value={q.options} onChange={e => change(i, 'options', e.target.value)} /></label>}
          <label className="row"><input type="checkbox" checked={q.required} onChange={e => change(i, 'required', e.target.checked)} /> Applicant must answer</label>
          <button type="button" onClick={() => setQuestions(questions.filter((_, n) => n !== i))}>Remove question</button>
        </div>)}
        {questions.length < 20 && <button type="button" onClick={() => setQuestions([...questions, { text: '', kind: 'short', options: '', required: true }])}>+ Add question</button>}
      </div>
    </section>
    <button type="button" onClick={onClose}>Cancel</button>{' '}
    <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save job'}</button>
  </form>
}

function Answers({ job, onClose }) {
  const { data, error } = useLoad(() => api.questions.answers(job.slug), `answers-${job.slug}`)
  if (!data) return <Status error={error} />
  return <>
    <PageHead title={`Answers: ${job.title}`} sub={`${data.length} applicants`} />
    <button onClick={onClose}>Back to jobs</button>
    {data.map(a => <details className="box u-mt-3" key={a.id}><summary>{a.candidate}</summary>
      {a.items.map((item, i) => <p key={i}><strong>{item.question}</strong><br />{item.answer || 'No answer'}</p>)}</details>)}
    {!data.length && <div className="empty">No answers yet</div>}
  </>
}

export default function Jobs() {
  const [version, setVersion] = useState(0)
  const [view, setView] = useState(null)        // null = list, otherwise { type, job }
  const [removing, setRemoving] = useState(null)
  const [message, setMessage] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.employer.jobs), `employer-jobs-${version}`)
  if (!data) return <Status error={error} />

  const close = () => setView(null)
  if (view?.type === 'form') return <JobForm job={view.job} onClose={() => { close(); setVersion(v => v + 1) }}
    onSaved={() => { close(); setMessage('Job saved'); setVersion(v => v + 1) }} />
  if (view?.type === 'answers') return <Answers job={view.job} onClose={close} />

  const remove = async slug => {
    try { await api.employer.jobs.remove(slug); setMessage('Job deleted'); setVersion(v => v + 1) }
    catch (err) { setMessage(err.message) }
    setRemoving(null)
  }

  return <>
    <div className="page-head">
      <PageHead title="My jobs" sub={`${data.length} jobs`} />
      <button className="btn" onClick={() => { setMessage(''); setView({ type: 'form' }) }}>Add job</button>
    </div>
    {message && <p role="status">{message}</p>}
    <div className="table-wrap"><table>
      <thead><tr><th>Title</th><th>Location</th><th>Deadline</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{data.map(j => <tr key={j.id}>
        <td>{j.title}</td><td>{j.location}</td><td>{j.deadline || 'None'}</td><td>{j.is_active ? 'Live' : 'Closed'}</td>
        <td>{removing === j.id
          ? <>Delete this job and its applications? <button className="btn btn--danger" onClick={() => remove(j.slug)}>Yes, delete</button>{' '}
            <button onClick={() => setRemoving(null)}>No</button></>
          : <><button onClick={() => setView({ type: 'form', job: j })}>Edit</button>{' '}
            <button onClick={() => setView({ type: 'answers', job: j })}>Answers</button>{' '}
            <button onClick={() => setRemoving(j.id)}>Delete</button></>}</td>
      </tr>)}</tbody>
    </table>{!data.length && <div className="empty">No jobs yet</div>}</div>
  </>
}
