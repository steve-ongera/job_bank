import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const KINDS = { short: 'Short answer', long: 'Long answer', yesno: 'Yes or no', choice: 'Pick one', number: 'Number' }

function Editor({ slug }) {
  const [rows, setRows] = useState(null)
  const [message, setMessage] = useState('')
  const { data, error } = useLoad(() => Promise.all([api.questions.get(slug), api.questions.answers(slug)]), `editor-${slug}`)
  if (!data) return <Status error={error} />
  const [saved, answered] = data
  const list = rows || saved.map(q => ({ ...q, options: q.options.join(', ') }))
  const change = (i, key, value) => setRows(list.map((q, n) => n === i ? { ...q, [key]: value } : q))
  const save = async e => {
    e.preventDefault()
    try {
      await api.questions.save(slug, list.map(q => ({ ...q, options: String(q.options).split(',') })))
      setMessage('Questions saved')
    } catch (err) { setMessage(err.message) }
  }

  return <>
    {message && <p role="status">{message}</p>}
    <form onSubmit={save}>
      {list.map((q, i) => <div className="card card__body form-grid u-mb-3" key={i}>
        <label className="field span-2">Question {i + 1}<input required maxLength={300} value={q.text} onChange={e => change(i, 'text', e.target.value)} /></label>
        <label className="field">Answer type<select value={q.kind} onChange={e => change(i, 'kind', e.target.value)}>
          {Object.entries(KINDS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
        {q.kind === 'choice' && <label className="field">Options, separated by commas<input required value={q.options} onChange={e => change(i, 'options', e.target.value)} /></label>}
        <label className="row"><input type="checkbox" checked={q.required} onChange={e => change(i, 'required', e.target.checked)} /> Required</label>
        <button type="button" onClick={() => setRows(list.filter((_, n) => n !== i))}>Remove</button>
      </div>)}
      <button type="button" onClick={() => setRows([...list, { text: '', kind: 'short', options: '', required: true }])}>Add question</button>{' '}
      <button className="btn">Save questions</button>
    </form>
    <h2 className="u-mt-4">Applicant answers</h2>
    {answered.map(a => <details className="box u-mt-2" key={a.id}><summary>{a.candidate}</summary>
      {a.items.map((item, i) => <p key={i}><strong>{item.question}</strong><br />{item.answer || 'No answer'}</p>)}</details>)}
    {!answered.length && <div className="empty">No answers yet</div>}
  </>
}

export default function Questions() {
  const [slug, setSlug] = useState('')
  const { data: jobs, error } = useLoad(() => fetchAll(api.employer.jobs), 'question-jobs')
  if (!jobs) return <Status error={error} />

  return <>
    <PageHead title="Application questions" sub="Ask applicants your own questions for each job" />
    <div className="card filters u-mb-3"><select value={slug} aria-label="Job" onChange={e => setSlug(e.target.value)}>
      <option value="">Choose a job</option>{jobs.map(j => <option key={j.id} value={j.slug}>{j.title}</option>)}</select></div>
    {slug && <Editor key={slug} slug={slug} />}
  </>
}
