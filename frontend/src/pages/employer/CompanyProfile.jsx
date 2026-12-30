// src/pages/employer/CompanyProfile.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import CompanyLogo from '../../components/CompanyLogo.jsx'
import { api } from '../../services/api'

const SECTIONS = [
  { title: 'Company details', icon: 'building', fields: [
    { name: 'name', label: 'Company name', required: true },
    { name: 'website', label: 'Website', type: 'url', hint: 'Include https://' },
    { name: 'about', label: 'About the company', area: true },
  ] },
  { title: 'Contact and location', icon: 'geo-alt', fields: [
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'phone', label: 'Phone' },
    { name: 'city', label: 'City' },
    { name: 'address', label: 'Address' },
  ] },
]

export default function CompanyProfile() {
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [failed, setFailed] = useState('')
  const [preview, setPreview] = useState('')
  const { data, error } = useLoad(api.employer.company, `company-${version}`)
  if (!data) return <Status error={error} />

  const all = SECTIONS.flatMap(s => s.fields)
  const missing = all.filter(f => !data[f.name])
  const complete = Math.round(((all.length - missing.length) / all.length) * 100)

  const save = async e => {
    e.preventDefault()
    const form = e.target
    const body = new FormData(form)
    if (!body.get('logo')?.size) body.delete('logo')
    setBusy(true)
    setNotice('')
    setFailed('')
    try {
      await api.employer.saveCompany(body)
      setNotice('Company profile saved.')
      form.elements.logo.value = ''
      setPreview('')
      setVersion(v => v + 1)
    } catch (err) {
      setFailed(err.message)
    }
    setBusy(false)
  }

  const pickLogo = e => {
    const file = e.target.files[0]
    setFailed('')
    if (file && file.size > 2 * 1024 * 1024) {
      e.target.value = ''
      setPreview('')
      setFailed('The logo must be 2 MB or smaller.')
      return
    }
    setPreview(file ? URL.createObjectURL(file) : '')
  }

  return <>
    <PageHead title="Company profile" home="/employer" sub="What candidates see about you">
      <Link className="btn btn--outline-primary" to={`/companies/${data.slug}`}>
        <i className="bi bi-eye" /> View public page
      </Link>
    </PageHead>
    {notice && <div className="alert--success" role="status">{notice}</div>}
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card u-mb-3">
      <div className="card__body u-flex u-center u-gap-3">
        <CompanyLogo src={data.logo} name={data.name} size={56} />
        <div>
          <h2 className="card__title">{data.name}</h2>
          <small>{data.city || 'City not set'}, {data.country}</small>
        </div>
        <span className={data.is_verified ? 'badge--success' : 'badge--warning'}>
          <i className={`bi bi-${data.is_verified ? 'patch-check' : 'clock'}`} />
          {data.is_verified ? 'Verified' : 'Not verified'}
        </span>
      </div>
    </section>

    <section className="card u-mb-3">
      <div className="card__body meter">
        <p><span>Profile completeness</span><b>{complete}%</b></p>
        <div className="progress"><span style={{ width: `${complete}%` }} /></div>
        {missing.length > 0 && <small>Still to add: {missing.map(f => f.label.toLowerCase()).join(', ')}</small>}
      </div>
    </section>

    <form onSubmit={save} onReset={() => setPreview('')}>
      <section className="card u-mb-3">
        <div className="card__head">
          <h2 className="card__title"><i className="bi bi-image" /> Company logo</h2>
        </div>
        <div className="card__body u-flex u-center u-gap-4">
          <CompanyLogo src={preview || data.logo} name={data.name} size={96} />
          <label className="field">
            <span className="field__label">Upload a new logo</span>
            <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" onChange={pickLogo} />
            <span className="field__hint">PNG, JPG or WEBP, up to 2 MB. Save the profile to apply it.</span>
          </label>
        </div>
      </section>

      {SECTIONS.map(section => <section className="card u-mb-3" key={section.title}>
        <div className="card__head">
          <h2 className="card__title"><i className={`bi bi-${section.icon}`} /> {section.title}</h2>
        </div>
        <div className="card__body form-grid">
          {section.fields.map(f => <label key={f.name} className={`field${f.area ? ' span-2' : ''}`}>
            <span className="field__label">{f.label}</span>
            {f.area
              ? <textarea name={f.name} rows="6" defaultValue={data[f.name]} />
              : <input name={f.name} type={f.type || 'text'} defaultValue={data[f.name]} required={f.required} />}
            {f.hint && <span className="field__hint">{f.hint}</span>}
          </label>)}
        </div>
      </section>)}
      <div className="u-flex u-end u-gap-2">
        <button type="reset">Undo changes</button>
        <button className="btn" disabled={busy}>
          <i className="bi bi-check-lg" /> {busy ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </form>
  </>
}