import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const inputs = [['headline', 'Headline'], ['phone', 'Phone'], ['city', 'City'], ['nationality', 'Nationality'], ['experience_years', 'Years of experience', 'number']]

export default function Profile() {
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const { data, error } = useLoad(() => Promise.all([api.seeker.profile(), api.seeker.matches(), api.seeker.documents()]), `seeker-profile-${version}`)
  if (!data) return <Status error={error} />
  const [profile, me, documents] = data

  const run = async (task, done) => {
    try { const res = await task(); setMessage(done(res)); setVersion(v => v + 1) }
    catch (err) { setMessage(err.message) }
  }
  const readCv = e => {
    const body = new FormData()
    body.append('cv', e.target.files[0])
    run(() => api.seeker.uploadCv(body), r => !r.readable ? 'CV saved, but we could not read its text. Please fill in the form.'
      : `CV saved. Filled: ${r.filled.join(', ') || 'nothing new'}. Please check the details.`)
  }
  const addDocument = e => {
    e.preventDefault()
    const form = e.target
    run(() => api.seeker.addDocument(new FormData(form)), () => { form.reset(); return 'Document uploaded' })
  }

  const submit = async e => {
    e.preventDefault()
    const body = new FormData(e.target)
    try { await api.seeker.saveProfile(body); setMessage('Saved'); setVersion(v => v + 1) }
    catch (err) { setMessage(err.message) }
  }

  return <>
    <PageHead title="My profile and CV" sub="What employers learn about you" />
    {message && <p role="status">{message}</p>}
    <div className="card card__body u-mb-3">
      <strong>Profile {me.completion}% complete</strong>
      <div className="progress"><span style={{ width: `${me.completion}%` }} /></div>
      {me.missing.length > 0 && <p>Still needed: {me.missing.join(', ')}</p>}
      <label className="field u-mt-3">{profile.has_cv ? 'Replace CV' : 'Upload CV'} (PDF or Word, 5 MB max). We fill empty fields from it.
        <input type="file" accept=".pdf,.doc,.docx" onChange={readCv} /></label>
    </div>
    <form className="card card__body form-grid" key={version} onSubmit={submit}>
      {inputs.map(([name, label, type = 'text']) => <label className="field" key={name}>{label}
        <input name={name} type={type} min={type === 'number' ? 0 : undefined} defaultValue={profile[name]} /></label>)}
      <label className="field">Sector<select name="sector" defaultValue={profile.sector}>
        <option value="">Choose</option><option value="aviation">Aviation</option><option value="marine">Marine</option>
      </select></label>
      <label className="field span-2">About you<textarea name="summary" defaultValue={profile.summary} /></label>
      <button className="btn">Save profile</button>
    </form>
    <form className="card filters u-mt-3" onSubmit={addDocument}>
      <input name="title" placeholder="Document name, e.g. Degree certificate" required />
      <input name="file" type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" required />
      <button className="btn">Upload document</button>
    </form>
    {documents.map(d => <div className="box u-mt-3" key={d.id}>{d.title}{' '}
      <button onClick={() => run(() => api.seeker.removeDocument(d.id), () => 'Removed')}>Remove</button></div>)}
  </>
}
