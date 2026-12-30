// Everything about the job seeker on one page
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import CvPreview from '../../components/CvPreview.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'
import { Section } from './Background.jsx'

const levels = [['certificate', 'Certificate'], ['diploma', 'Diploma'], ['degree', 'Degree'], ['masters', 'Masters or higher']]
const dates = [['start_date', 'Start date', 'date', true], ['end_date', 'End date', 'date']]
const basic = [['headline', 'Headline'], ['phone', 'Phone'], ['city', 'City'], ['nationality', 'Nationality'], ['experience_years', 'Years of experience', 'number']]
const more = [['job_field', 'Preferred job field'], ['job_location', 'Preferred location']]
const long = [['hobbies', 'Hobbies'], ['awards', 'Honours and awards'], ['links', 'Portfolio and social links, one per line']]

export default function Profile() {
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState(false)
  const { data, error } = useLoad(() => Promise.all([api.seeker.profile(), api.seeker.matches(), api.seeker.documents(),
    api.seeker.extra(), api.extras.licenceTypes()]), `profile-${version}`)
  if (!data) return <Status error={error} />
  const [profile, me, documents, extra, overview] = data
  const refresh = () => setVersion(v => v + 1)

  const run = async (task, done) => {
    try { const res = await task(); setMessage(done(res)); refresh() } catch (err) { setMessage(err.message) }
  }
  const readCv = e => {
    const body = new FormData()
    body.append('cv', e.target.files[0])
    run(() => api.seeker.uploadCv(body), r => `CV saved. Filled: ${r.filled.join(', ') || 'nothing new'}. Please check the details.`)
  }
  const save = e => {
    e.preventDefault()
    const all = Object.fromEntries(new FormData(e.target))
    const extras = {}
    for (const [key] of [...more, ...long]) { extras[key] = all[key]; delete all[key] }
    if (all.experience_years === '') delete all.experience_years
    run(() => Promise.all([api.seeker.saveProfile(all), api.seeker.saveExtra(extras)]), () => 'Saved')
  }
  const addDocument = e => {
    e.preventDefault()
    const form = e.target
    run(() => api.seeker.addDocument(new FormData(form)), () => { form.reset(); return 'Document uploaded' })
  }

  return <>
    <PageHead title="My profile" sub="A complete profile gets you noticed" />
    {message && <p role="status">{message}</p>}
    <div className="card card__body u-mb-3">
      <strong>{me.completion}% complete</strong>
      <div className="progress"><span style={{ width: `${me.completion}%` }} /></div>
      {me.missing.length > 0 && <p>Add: {me.missing.join(', ')}</p>}
      <label className="field">{profile.has_cv ? 'Replace your CV' : 'Upload your CV'} (PDF or Word). We fill empty fields from it.
        <input type="file" accept=".pdf,.doc,.docx" onChange={readCv} /></label>
      {profile.has_cv && <button className="u-mt-2" onClick={() => setPreview(true)}>Preview and download CV</button>}
    </div>

    <form className="card card__body form-grid u-mb-3" key={version} onSubmit={save}>
      {basic.map(([name, label, type = 'text']) => <label className="field" key={name}>{label}
        <input name={name} type={type} defaultValue={profile[name]} /></label>)}
      <label className="field">Sector<select name="sector" defaultValue={profile.sector}>
        <option value="">Choose</option><option value="aviation">Aviation</option><option value="marine">Marine</option></select></label>
      {more.map(([name, label]) => <label className="field" key={name}>{label}<input name={name} defaultValue={extra[name]} /></label>)}
      <label className="field span-2">Summary<textarea name="summary" defaultValue={profile.summary} /></label>
      {long.map(([name, label]) => <label className="field span-2" key={name}>{label}<textarea name={name} defaultValue={extra[name]} /></label>)}
      <button className="btn">Save profile</button>
    </form>

    <Section title="Work experience" resource={api.seeker.experience} onChange={refresh} label={i => `${i.role} at ${i.employer}`}
      fields={[['employer', 'Employer', 'text', true], ['role', 'Role', 'text', true], ...dates]} />
    <Section title="Education" resource={api.seeker.education} onChange={refresh} label={i => `${i.qualification}, ${i.institution}`}
      fields={[['institution', 'Institution', 'text', true], ['qualification', 'Qualification', 'text', true], ['level', 'Level', '', true, levels], ...dates]} />
    <Section title="Skills" resource={api.extras.skills} onChange={refresh} label={i => `${i.name}, ${i.level}`}
      fields={[['name', 'Skill', 'text', true], ['level', 'Level', 'text']]} />
    <Section title="Licences and certifications" resource={api.seeker.licences} onChange={refresh} label={i => `${i.licence_name} ${i.number}`}
      fields={[['licence', 'Licence', '', true, overview.licence_types.map(l => [l.id, l.name])], ['number', 'Number', 'text'], ['expires_on', 'Expires', 'date']]} />
    <Section title="References" resource={api.extras.references} onChange={refresh} label={i => `${i.name}, ${i.relationship}`}
      fields={[['name', 'Name', 'text', true], ['relationship', 'Relationship', 'text', true], ['email', 'Email', 'email'], ['phone', 'Phone', 'text']]} />

    <form className="card filters" onSubmit={addDocument}>
      <input name="title" placeholder="Document name, e.g. Degree certificate" required />
      <input name="file" type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" required />
      <button className="btn">Upload document</button>
    </form>
    {documents.map(d => <div className="box u-mt-3" key={d.id}>{d.title}{' '}
      <button onClick={() => run(() => api.seeker.removeDocument(d.id), () => 'Removed')}>Remove</button></div>)}

    <Modal open={preview} title="My CV" size="xl" onClose={() => setPreview(false)}>
      {preview && <CvPreview id={0} name="mine" base="seeker" />}
    </Modal>
  </>
}
