// Fill in, preview, edit, then submit
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Modal from '../../components/Modal.jsx'
import CvPreview from '../../components/CvPreview.jsx'
import { api } from '../../services/api'

export default function ApplyBox({ job, onDone }) {
  const [open, setOpen] = useState(false)
  const [review, setReview] = useState(false)
  const [form, setForm] = useState({})
  const [failed, setFailed] = useState('')
  const [busy, setBusy] = useState(false)
  const { data: profile } = useLoad(() => api.seeker.profile(), 'apply-profile')
  const fields = [['full_name', 'Full name'], ['phone', 'Phone'], ['experience_years', 'Years of experience', 'number']]
  const change = name => e => setForm({ ...form, [name]: e.target.value })

  const start = async () => {
    const account = await api.account.get()
    setForm({ full_name: `${account.first_name} ${account.last_name}`.trim(), phone: profile?.phone || '',
      experience_years: profile?.experience_years ?? 0, cover_letter: '' })
    setReview(false); setFailed(''); setOpen(true)
  }
  const submit = async () => {
    setBusy(true); setFailed('')
    try { await api.seeker.apply(job.slug, form); setOpen(false); onDone() }
    catch (err) { setFailed(err.message) }
    finally { setBusy(false) }
  }

  return <>
    <button className="btn" onClick={start}>Apply through portal</button>
    <Modal open={open} title={`Apply: ${job.title}`} size="xl" onClose={() => setOpen(false)}>
      {failed && <div className="alert--danger" role="alert">{failed}</div>}
      {!review ? <form onSubmit={e => { e.preventDefault(); setReview(true) }}>
        {fields.map(([name, label, type = 'text']) => <label className="field u-mb-3" key={name}>{label}
          <input type={type} value={form[name] ?? ''} onChange={change(name)} required /></label>)}
        <label className="field">Cover letter and links<textarea value={form.cover_letter || ''} onChange={change('cover_letter')} /></label>
        <button className="btn u-mt-3">Preview application</button>
      </form> : <>
        <dl className="kv">{fields.map(([name, label]) => <div key={name} style={{ display: 'contents' }}><dt>{label}</dt><dd>{form[name]}</dd></div>)}
          <dt>Cover letter</dt><dd className="pre">{form.cover_letter || 'None'}</dd></dl>
        <h3>Your CV</h3>
        <CvPreview id={0} name="mine" base="seeker" />
        <div className="u-flex u-gap-2 u-mt-3">
          <button onClick={() => setReview(false)}>Edit details</button>
          <button className="btn" disabled={busy} onClick={submit}>Submit application</button>
        </div>
      </>}
    </Modal>
  </>
}
