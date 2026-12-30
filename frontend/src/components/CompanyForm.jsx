// src/components/CompanyForm.jsx: admin add and edit form for every company field
import { useState } from 'react'
import Modal from './Modal.jsx'
import CompanyLogo from './CompanyLogo.jsx'
import { api } from '../services/api'

const INPUTS = [
  { name: 'name', label: 'Company name', required: true, maxLength: 150 },
  { name: 'website', label: 'Website (include https://)', type: 'url' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', maxLength: 30 },
  { name: 'address', label: 'Address', maxLength: 200 },
  { name: 'city', label: 'City', maxLength: 80 },
  { name: 'country', label: 'Country', required: true, maxLength: 80, initial: 'Kenya' },
  { name: 'founded_year', label: 'Founded year', type: 'number', min: 1800, max: new Date().getFullYear() },
]

export default function CompanyForm({ item, onClose, onSaved }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!item) return null
  const close = () => { setError(''); onClose() }

  const save = async e => {
    e.preventDefault()
    const body = new FormData(e.target)
    body.set('is_verified', e.target.elements.is_verified.checked ? 'true' : 'false')
    const logo = body.get('logo')
    if (!logo?.size) body.delete('logo')
    else if (logo.size > 2 * 1024 * 1024) return setError('The logo must be 2 MB or smaller.')
    setBusy(true)
    setError('')
    try {
      await (item.slug ? api.companies.update(item.slug, body) : api.companies.create(body))
      onSaved()
    } catch (err) { setError(err.message) }
    setBusy(false)
  }

  return <Modal open title={item.slug ? `Edit ${item.name}` : 'Add company'} size="lg" onClose={close}>
    {error && <div className="alert--danger" role="alert">{error}</div>}
    <form key={item.slug || 'new'} onSubmit={save}>
      <div className="form-grid">
        {INPUTS.map(({ name, label, initial = '', ...props }) => <label key={name} className="field">
          <span className="field__label">{label}</span>
          <input name={name} defaultValue={item[name] ?? initial} {...props} />
        </label>)}
        <label className="field">
          <span className="field__label">Sector</span>
          <select name="sector" defaultValue={item.sector || ''}>
            <option value="">Not set</option>
            <option value="aviation">Aviation</option>
            <option value="marine">Marine</option>
          </select>
        </label>
        <label className="field">
          <span className="field__label">Logo (PNG, JPG or WEBP, up to 2 MB)</span>
          <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" />
        </label>
        {item.logo && <div className="span-2"><CompanyLogo src={item.logo} name={item.name} size={72} /></div>}
        <label className="field span-2">
          <span className="field__label">About</span>
          <textarea name="about" rows="5" defaultValue={item.about || ''} />
        </label>
        <label className="u-flex u-center u-gap-2 span-2">
          <input type="checkbox" name="is_verified" defaultChecked={!!item.is_verified} /> Verified company
        </label>
      </div>
      <div className="u-flex u-end u-gap-2 u-mt-4">
        <button type="button" onClick={close}>Cancel</button>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  </Modal>
}