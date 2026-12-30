// src/components/ResourceForm.jsx: add and edit form built from config/adminFields
import { useState } from 'react'
import Modal from './Modal.jsx'
import { FIELDS } from '../config/adminFields'

const label = name => name.replaceAll('_', ' ')

export default function ResourceForm({ type, resource, item, fields = FIELDS[type], companies = [], note, onClose, onSaved }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!item) return null
  const close = () => { setError(''); onClose() }

  const save = async e => {
    e.preventDefault()
    const form = new FormData(e.target)
    const body = Object.fromEntries(fields.map(([n, t]) =>
      [n, t === 'checkbox' ? form.has(n) : t === 'date' ? form.get(n) || null : form.get(n)]))
    setBusy(true)
    try {
      await (item.slug ? resource.update(item.slug, body) : resource.create(body))
      setError('')
      onSaved()
    } catch (err) { setError(err.message) }
    setBusy(false)
  }

  const input = ([name, kind, options]) => {
    const value = item[name] ?? (name === 'is_active')
    const props = { name, defaultValue: value || '', required: true }
    if (kind === 'date') return <input type="date" name={name} defaultValue={value || ''} />
    if (kind === 'checkbox') return <input type="checkbox" name={name} defaultChecked={!!value} />
    if (kind === 'textarea') return <textarea rows="5" {...props} required={['description', 'body'].includes(name)} />
    if (kind === 'select') return <select {...props}>
      <option value="">Choose…</option>
      {(options?.map(o => [o, o]) || companies.map(c => [c.id, c.name])).map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
    return <input {...props} />
  }

  return <Modal open title={`${item.slug ? 'Edit' : 'Add'} ${label(type)}`} size="lg" onClose={close}>
    {error && <div className="alert--danger" role="alert">{error}</div>}
    <form key={item.slug || 'new'} onSubmit={save}>
      {note && <p><i className="bi bi-building" /> {note}</p>}
      <div className="form-grid">
        {fields.map(f => <label key={f[0]} className={`field${f[1] === 'textarea' ? ' span-2' : ''}`}>
          <span className="field__label cap">{label(f[0])}</span>
          {input(f)}
        </label>)}
      </div>
      <div className="u-flex u-end u-gap-2 u-mt-4">
        <button type="button" onClick={close}>Cancel</button>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  </Modal>
}