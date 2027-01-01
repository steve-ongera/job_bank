// Application form used by the website (guests) and the job seeker portal
import { useState } from 'react'
import useLoad from '../hooks/useLoad'
import CvPreview from './CvPreview.jsx'
import { api } from '../services/api'

export default function ApplyForm({ job, profile, account, onDone }) {
  const seeker = Boolean(profile)
  const [form, setForm] = useState({ full_name: account ? `${account.first_name} ${account.last_name}`.trim() : '',
    email: account?.email || '', phone: profile?.phone || '', experience_years: profile?.experience_years ?? '', cover_letter: '' })
  const [answers, setAnswers] = useState({})
  const [source, setSource] = useState(profile?.has_cv ? 'profile' : 'upload')
  const [file, setFile] = useState(null)
  const [review, setReview] = useState(false)
  const [failed, setFailed] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const { data: questions } = useLoad(() => api.questions.get(job.slug), `questions-${job.slug}`)
  if (!questions) return <p>Loading form...</p>

  const set = name => e => setForm({ ...form, [name]: e.target.value })
  const answer = id => e => setAnswers({ ...answers, [id]: e.target.value })
  const pick = async e => {
    const chosen = e.target.files[0] || null
    setFile(chosen); setFailed(''); setNote('')
    if (!chosen) return
    setNote('Reading your CV...')
    const body = new FormData()
    body.append('cv', chosen)
    try {
      const found = await api.readCv(body)
      // only fill what is still empty, so typed answers are never replaced
      setForm(current => {
        const filled = { ...current }
        for (const key of ['full_name', 'email', 'phone', 'experience_years'])
          if (filled[key] === '' && found[key] !== '') filled[key] = found[key]
        return filled
      })
      setNote(found.readable ? 'We filled in what we could. Please check each field.' : 'We could not read this file. Please type your details.')
    } catch {
      setNote('We could not read this file. Please type your details.')
    }
  }
  const next = e => {
    e.preventDefault()
    if (source === 'upload' && !file) return setFailed('Choose a CV file.')
    setFailed(''); setReview(true)
  }
  const submit = async () => {
    setBusy(true); setFailed('')
    const body = new FormData()
    Object.entries(form).forEach(([k, v]) => body.append(k, v))
    body.append('answers', JSON.stringify(answers))
    if (source === 'upload') body.append('cv', file)
    try { await api.applyTo(job.slug, body); onDone() }
    catch (err) { setFailed(err.message); setBusy(false) }
  }

  const input = (name, label, type = 'text') => <label className="field">{label} *
    <input type={type} required value={form[name]} onChange={set(name)} readOnly={name === 'email' && seeker} /></label>

  const question = q => {
    const props = { required: q.required, value: answers[q.id] || '', onChange: answer(q.id) }
    const options = q.kind === 'yesno' ? ['Yes', 'No'] : q.options
    return <label className="field" key={q.id}>{q.text}{q.required && ' *'}
      {q.kind === 'long' ? <textarea rows={4} {...props} />
        : ['yesno', 'choice'].includes(q.kind)
          ? <select {...props}><option value="">Select an answer</option>{options.map(o => <option key={o}>{o}</option>)}</select>
          : <input type={q.kind === 'number' ? 'number' : 'text'} min="0" {...props} />}
    </label>
  }

  if (review) return <div className="stack">
    <h3>Check your application</h3>
    {failed && <p className="error" role="alert">{failed}</p>}
    <p>{form.full_name}<br />{form.email}<br />{form.phone}<br />{form.experience_years} years of experience</p>
    {questions.map(q => <p key={q.id}><strong>{q.text}</strong><br />{answers[q.id] || 'No answer'}</p>)}
    <p className="pre"><strong>Cover letter</strong><br />{form.cover_letter || 'None'}</p>
    {source === 'profile'
      ? <CvPreview id={0} name="mine" base="seeker" />
      : <p>CV: <a href={URL.createObjectURL(file)} target="_blank" rel="noreferrer">{file.name}</a></p>}
    <button type="button" onClick={() => setReview(false)}>Edit details</button>
    <button type="button" className="btn" disabled={busy} onClick={submit}>{busy ? 'Sending...' : 'Submit application'}</button>
  </div>

  return <form className="stack" onSubmit={next}>
    <h3>Apply for {job.title}</h3>
    {failed && <p className="error" role="alert">{failed}</p>}
    <label className="field">CV *
      {profile?.has_cv && <select value={source} onChange={e => setSource(e.target.value)}>
        <option value="profile">Use the CV on my profile</option><option value="upload">Upload a new CV for this job</option></select>}
      {source === 'upload' && <input type="file" accept=".pdf,.doc,.docx" onChange={pick} />}
      {file && source === 'upload' && <small>{file.name}</small>}
    </label>
    {note && <p role="status">{note}</p>}
    {input('full_name', 'Full name')}
    {input('email', 'Email', 'email')}
    {input('phone', 'Phone', 'tel')}
    {input('experience_years', 'Years of experience', 'number')}
    {questions.map(question)}
    <label className="field">Cover letter<textarea rows={5} value={form.cover_letter} onChange={set('cover_letter')} /></label>
    <button className="btn">Preview application</button>
  </form>
}
