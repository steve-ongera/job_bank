// src/pages/employer/CompanyProfile.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

// [field, label, weight, required]. Keep in step with profile_percent() in portal.py
const FIELDS = [['name', 'Company name', 10, true], ['about', 'About the company', 20, true], ['email', 'Email', 15, true],
  ['phone', 'Phone', 15, true], ['city', 'City', 15, true], ['address', 'Address', 15, true],
  ['logo', 'Logo', 5, false], ['website', 'Website', 5, false]]
const NEEDED = 90

const Star = () => <span style={{ color: '#dc3d43' }} aria-hidden="true"> *</span>

export default function CompanyProfile() {
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const { data, error } = useLoad(() => api.employer.company(), `company-${version}`)
  if (!data) return <Status error={error} />

  const percent = FIELDS.reduce((sum, [key, , weight]) => sum + (data[key] ? weight : 0), 0)
  const missing = FIELDS.filter(([key]) => !data[key]).map(([, label]) => label)

  const save = async e => {
    e.preventDefault()
    const body = new FormData(e.target)
    if (!body.get('logo')?.size) body.delete('logo')
    try { await api.employer.saveCompany(body); setMessage('Profile saved'); setVersion(v => v + 1) }
    catch (err) { setMessage(err.message) }
  }

  const input = (name, type = 'text', hint) => {
    const [, label, , required] = FIELDS.find(f => f[0] === name)
    return <label className="field">
      <span className="field__label">{label}{required && <Star />}</span>
      <input name={name} type={type} required={required} defaultValue={data[name]} />
      {hint && <span className="field__hint">{hint}</span>}
    </label>
  }

  return <>
    <div className="page-head">
      <PageHead title="Company profile" sub="What candidates see about you" />
      <Link className="btn ghost" to={`/companies/${data.slug}`}>View public page</Link>
    </div>
    {message && <p role="status">{message}</p>}

    <div className="card card__body u-mb-3">
      <strong>{data.name}</strong> {data.is_verified && <span className="badge--success">Verified</span>}
      <p>Profile completeness: {percent}%</p>
      <div className="progress"><span style={{ width: `${percent}%` }} /></div>
      {percent < NEEDED
        ? <div className="alert--warning u-mt-3">Reach {NEEDED}% to post jobs. Still to add: {missing.join(', ')}.</div>
        : <p>Your profile is ready. <Link to="/employer/jobs">Post a job</Link></p>}
      <small>Fields marked with <Star /> are required.</small>
    </div>

    <form key={version} onSubmit={save}>
      <section className="card u-mb-3">
        <div className="card__head"><h2 className="card__title">Company details</h2></div>
        <div className="card__body form-grid">
          {input('name')}
          {input('website', 'url', 'Include https://')}
          <label className="field span-2">
            <span className="field__label">About the company<Star /></span>
            <textarea name="about" rows={6} required defaultValue={data.about} />
          </label>
          <label className="field span-2">
            <span className="field__label">Logo</span>
            {data.logo && <img src={data.logo} alt="Current logo" style={{ width: 90, height: 90, objectFit: 'contain' }} />}
            <input name="logo" type="file" accept=".png,.jpg,.jpeg,.webp" />
            <span className="field__hint">PNG, JPG or WEBP, up to 2 MB</span>
          </label>
        </div>
      </section>
      <section className="card">
        <div className="card__head"><h2 className="card__title">Contact and location</h2></div>
        <div className="card__body form-grid">
          {input('email', 'email')}
          {input('phone', 'tel')}
          {input('city')}
          {input('address')}
        </div>
        <div className="card__foot">
          <button type="reset">Undo changes</button>
          <button className="btn">Save profile</button>
        </div>
      </section>
    </form>
  </>
}
