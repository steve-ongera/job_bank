// src/pages/admin/Ads.jsx
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Modal from '../../components/Modal.jsx'
import { PageHead, Pager, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 10
const PLACEMENTS = {
  home_top: 'Home: top banner', home_inline: 'Home: between listings', home_sidebar: 'Home: sidebar',
  job_top: 'Job page: top banner', job_bottom: 'Job page: bottom banner',
}
const EMPTY = { name: '', advertiser: '', placement: 'home_top', kind: 'image', link_url: '', alt_text: '',
  adsense_slot: '', price: '0', starts_on: '', ends_on: '', weight: 1, is_active: true }

export default function Ads() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(null)
  const [file, setFile] = useState(null)
  const [doomed, setDoomed] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.ads), `ads-${version}`)
  if (!data) return <Status error={error} />

  const rows = data.filter(a =>
    (!filter || String(a.is_active) === filter) &&
    `${a.name} ${a.advertiser} ${PLACEMENTS[a.placement]}`.toLowerCase().includes(q.toLowerCase()))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))

  const open = ad => {
    setFile(null); setFailed('')
    setForm(ad ? { ...EMPTY, ...ad, starts_on: ad.starts_on || '', ends_on: ad.ends_on || '' } : EMPTY)
  }

  const run = async action => {
    setBusy(true); setFailed('')
    try {
      await action()
      setForm(null); setDoomed(null)
      setVersion(v => v + 1)
    } catch (err) {
      setFailed(err.message)
      setDoomed(null)
    }
    setBusy(false)
  }

  const save = e => {
    e.preventDefault()
    const body = new FormData()
    Object.keys(EMPTY).forEach(k => body.append(k, form[k]))
    if (file) body.append('image', file)
    run(() => form.id ? api.ads.update(form.id, body) : api.ads.create(body))
  }

  const set = key => e => setForm({ ...form, [key]: e.target.value })
  const input = (key, label, props) => <label className="field">
    <span className="field__label">{label}</span>
    <input value={form[key]} onChange={set(key)} {...props} />
  </label>
  const select = (key, label, options) => <label className="field">
    <span className="field__label">{label}</span>
    <select value={form[key]} onChange={set(key)}>
      {Object.entries(options).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  </label>

  return <>
    <PageHead title="Ads" sub="Banners shown on the home and job pages">
      <button onClick={() => setVersion(v => v + 1)}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      <button className="btn" onClick={() => open(null)}><i className="bi bi-plus-lg" /> New ad</button>
    </PageHead>

    {failed && !form && <div className="alert--danger" role="alert">{failed}</div>}

    <div className="tabs">
      {[['', 'All'], ['true', 'Active'], ['false', 'Paused']].map(([value, label]) =>
        <button key={label} className={filter === value ? 'is-active' : ''} onClick={() => { setFilter(value); setPage(1) }}>{label}</button>)}
    </div>

    <section className="card">
      <div className="filters">
        <input placeholder="Search name, advertiser or placement..." value={q} onChange={e => { setQ(e.target.value); setPage(1) }} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Ad</th><th>Placement</th><th>Price (KES)</th><th>Ends</th><th>Views</th><th>Clicks</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * SIZE, current * SIZE).map(a => <tr key={a.id}>
              <td><div className="cell-user">
                {a.image ? <img className="ad-thumb" src={a.image} alt="" /> : <i className="bi bi-megaphone" />}
                <div>{a.name}<br /><small>{a.advertiser || (a.kind === 'adsense' ? 'Google AdSense' : '-')}</small></div>
              </div></td>
              <td>{PLACEMENTS[a.placement]}</td>
              <td>{Number(a.price).toLocaleString()}</td>
              <td>{a.ends_on || '-'}</td>
              <td>{a.impressions.toLocaleString()}</td>
              <td>{a.clicks.toLocaleString()}</td>
              <td><span className={a.is_active ? 'badge--success' : 'badge--neutral'}>{a.is_active ? 'Active' : 'Paused'}</span></td>
              <td>
                <div className="row-actions">
                  <button aria-label="Edit" title="Edit" onClick={() => open(a)}><i className="bi bi-pencil" /></button>
                  <button aria-label={a.is_active ? 'Pause' : 'Resume'} title={a.is_active ? 'Pause' : 'Resume'} disabled={busy}
                    onClick={() => run(() => api.ads.update(a.id, { is_active: !a.is_active }))}>
                    <i className={`bi bi-${a.is_active ? 'pause' : 'play'}`} />
                  </button>
                  <button aria-label="Delete" title="Delete" onClick={() => setDoomed(a)}><i className="bi bi-trash" /></button>
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty"><i className="bi bi-megaphone" />No ads match</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <Modal open={!!form} title={form?.id ? 'Edit ad' : 'New ad'} size="lg" onClose={() => setForm(null)}
      footer={<>
        <button onClick={() => setForm(null)}>Cancel</button>
        <button className="btn" form="ad-form" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </>}>
      {form && <form id="ad-form" className="form-grid" onSubmit={save}>
        {failed && <div className="alert--danger span-2" role="alert">{failed}</div>}
        {input('name', 'Name', { required: true })}
        {input('advertiser', 'Advertiser')}
        {select('placement', 'Placement', PLACEMENTS)}
        {select('kind', 'Type', { image: 'Direct banner', adsense: 'Google AdSense unit' })}
        {form.kind === 'image' ? <>
          <label className="field span-2">
            <span className="field__label">Banner image</span>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" required={!form.image} onChange={e => setFile(e.target.files[0])} />
            <span className="field__hint">Up to 1 MB.{form.image ? ' Leave empty to keep the current banner.' : ''}</span>
          </label>
          {input('link_url', 'Link', { type: 'url', required: true })}
          {input('alt_text', 'Image description')}
        </> : input('adsense_slot', 'AdSense slot ID', { required: true })}
        {input('price', 'Price charged (KES)', { type: 'number', min: 0, step: '0.01' })}
        {input('weight', 'Weight (higher shows more often)', { type: 'number', min: 1 })}
        {input('starts_on', 'Starts', { type: 'date' })}
        {input('ends_on', 'Ends', { type: 'date' })}
        <label className="switch-row span-2">
          <input type="checkbox" className="switch" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Active
        </label>
      </form>}
    </Modal>

    <Modal open={!!doomed} title="Delete ad" size="sm" onClose={() => setDoomed(null)}
      footer={<>
        <button onClick={() => setDoomed(null)}>Cancel</button>
        <button className="btn btn--danger" disabled={busy} onClick={() => run(() => api.ads.remove(doomed.id))}>Delete</button>
      </>}>
      {doomed && `Delete "${doomed.name}" and its view and click history?`}
    </Modal>
  </>
}
