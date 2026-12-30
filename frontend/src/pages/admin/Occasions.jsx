// src/pages/admin/Occasions.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import SeasonalDecor from '../../components/SeasonalDecor.jsx'
import { PageHead, ConfirmDelete, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const THEMES = { 'new-year': 'New Year', christmas: 'Christmas', jamhuri: 'Jamhuri / Madaraka', eid: 'Eid' }
const BLANK = { name: '', theme: 'new-year', greeting: '', start_date: '', end_date: '', is_active: true }

export default function Occasions() {
  const [version, setVersion] = useState(0)
  const [form, setForm] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [failed, setFailed] = useState('')
  const [busy, setBusy] = useState(false)
  const { data, error } = useLoad(() => fetchAll(api.occasions), `occasions-${version}`)
  if (!data) return <Status error={error} />

  const reload = () => setVersion(v => v + 1)
  const set = (name, value) => setForm(f => ({ ...f, [name]: value }))
  const close = () => { setForm(null); setFailed('') }
  const run = async task => {
    setFailed('')
    try { await task(); reload(); return true }
    catch (err) { setFailed(err.message); return false }
  }

  const save = async e => {
    e.preventDefault()
    const body = new FormData(e.target)
    body.set('is_active', form.is_active ? 'true' : 'false')
    for (const name of ['left_image', 'right_image']) if (!body.get(name)?.size) body.delete(name)
    setBusy(true)
    const ok = await run(() => form.id ? api.occasions.update(form.id, body) : api.occasions.create(body))
    setBusy(false)
    if (ok) setForm(null)
  }
  const removeImages = () => run(() => api.occasions.update(form.id, { left_image: null, right_image: null }))
    .then(ok => ok && setForm(f => ({ ...f, left_image: null, right_image: null })))

  return <>
    <PageHead title="Occasions" sub="Seasonal decorations on the website search bar">
      <button className="btn" onClick={() => setForm(BLANK)}><i className="bi bi-plus-lg" /> Add occasion</button>
    </PageHead>
    {failed && !form && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card">
      <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Theme</th><th>From</th><th>To</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{data.map(o => <tr key={o.id}>
          <td><b>{o.name}</b><small>{o.greeting}</small></td>
          <td>{THEMES[o.theme]}</td>
          <td>{o.start_date || 'Any time'}</td>
          <td>{o.end_date || 'No end'}</td>
          <td><span className={o.is_active ? 'badge--success' : 'badge--neutral'}>{o.is_active ? 'On' : 'Off'}</span></td>
          <td><div className="row-actions">
            <button title={o.is_active ? 'Switch off' : 'Switch on'} aria-label={o.is_active ? 'Switch off' : 'Switch on'} onClick={() => run(() => api.occasions.update(o.id, { is_active: !o.is_active }))}>
              <i className={`bi bi-toggle-${o.is_active ? 'on' : 'off'}`} />
            </button>
            <button aria-label="Edit" onClick={() => setForm(o)}><i className="bi bi-pencil" /></button>
            <button aria-label="Delete" onClick={() => setRemoving(o)}><i className="bi bi-trash" /></button>
          </div></td>
        </tr>)}</tbody>
      </table></div>
      {!data.length && <div className="empty"><i className="bi bi-stars" />No occasions yet</div>}
    </section>

    <Modal open={!!form} title={form?.id ? 'Edit occasion' : 'Add occasion'} size="lg" onClose={close}>
      {form && <form onSubmit={save}>
        {failed && <div className="alert--danger" role="alert">{failed}</div>}
        <div className="band u-mb-3" style={{ height: 72 }}>
          <SeasonalDecor occasion={form} />
          <p style={{ position: 'relative', zIndex: 2, textAlign: 'center', color: '#fff' }}>Search bar preview</p>
        </div>
        <div className="form-grid">
          <label className="field">Name<input name="name" value={form.name} maxLength={80} required onChange={e => set('name', e.target.value)} /></label>
          <label className="field">Theme
            <select name="theme" value={form.theme} onChange={e => set('theme', e.target.value)}>
              {Object.entries(THEMES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <label className="field span-2">Greeting<input name="greeting" value={form.greeting} maxLength={120} placeholder="Happy New Year 2027 from AeroMarine!" onChange={e => set('greeting', e.target.value)} /></label>
          <label className="field">Show from<input type="date" name="start_date" value={form.start_date || ''} onChange={e => set('start_date', e.target.value)} /></label>
          <label className="field">Show until<input type="date" name="end_date" value={form.end_date || ''} onChange={e => set('end_date', e.target.value)} /></label>
          <label className="field">Left image (optional, up to 1 MB)<input type="file" name="left_image" accept="image/png,image/webp,image/gif" /></label>
          <label className="field">Right image (optional, up to 1 MB)<input type="file" name="right_image" accept="image/png,image/webp,image/gif" /></label>
          <label className="u-flex u-gap-2"><input type="checkbox" checked={form.is_active} onChange={e => set('is_active', e.target.checked)} /> Switched on</label>
        </div>
        <div className="u-flex u-end u-gap-2 u-mt-4">
          {(form.left_image || form.right_image) && <button type="button" onClick={removeImages}>Remove images</button>}
          <button type="button" onClick={close}>Cancel</button>
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>}
    </Modal>
    <ConfirmDelete item={removing} text={`Delete ${removing?.name}?`} onCancel={() => setRemoving(null)}
      onConfirm={async () => { await run(() => api.occasions.remove(removing.id)); setRemoving(null) }} />
  </>
}