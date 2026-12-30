// src/components/ResourceManager.jsx
import { useState } from 'react'
import useLoad from '../hooks/useLoad'
import Status from './Status.jsx'
import { api } from '../services/api'
import { FIELDS } from '../config/adminFields'

export default function Manage({ type, resource = api[type], fields = FIELDS[type] }) {
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const list = useLoad(() => resource.list({ page }), `${page}-${version}`)
  // the company dropdown lists the newest 8 pages at most
  const companies = useLoad(async () => {
    if (!fields.some(f => f[0] === 'company')) return []
    let all = [], n = 1, r
    do { r = await api.companies.list({ page: n }); all = all.concat(r.results) } while (r.next && n++ < 8)
    return all
  }, version)
  const run = async fn => {
    try { await fn(); setError(''); setEditing(null); setVersion(v => v + 1) }
    catch (e) { setError(e.message) }
  }
  const save = e => {
    e.preventDefault()
    const form = new FormData(e.target)
    const body = Object.fromEntries(fields.map(([n, t]) => [n, t === 'checkbox' ? form.has(n) : t === 'date' ? form.get(n) || null : form.get(n)]))
    run(() => editing.slug ? resource.update(editing.slug, body) : resource.create(body))
  }
  const input = ([name, kind, options]) => {
    const value = editing[name] ?? (name === 'is_active')
    const p = { name, defaultValue: value || '', required: true }
    if (kind === 'date') return <input type="date" name={name} defaultValue={value || ''} />
    if (kind === 'checkbox') return <input type="checkbox" name={name} defaultChecked={!!value} />
    if (kind === 'textarea') return <textarea rows="6" {...p} required={['description', 'body'].includes(name)} />
    if (kind === 'select') return <select {...p}><option value="">Choose…</option>
      {(options?.map(o => [o, o]) || companies.data?.map(c => [c.id, c.name]) || []).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    return <input {...p} />
  }
  return <>
    <h1 className="cap">{type}</h1>
    {error && <p className="error">{error}</p>}
    {editing ? (type === 'jobs' && !companies.data ? <Status error={companies.error} /> :
      <form className="box edit" key={editing.slug || 'new'} onSubmit={save}>
        {fields.map(f => <label key={f[0]} className={f[1] || ''}><span className="cap">{f[0].replace('_', ' ')}</span>{input(f)}</label>)}
        <div><button className="btn">Save</button> <button type="button" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>)
      : <button className="btn" onClick={() => setEditing({})}><i className="bi bi-plus-lg" /> Add new</button>}
    {!list.data ? <Status error={list.error} /> : <div className="scroll"><table><tbody>
      {list.data.results.map(row => <tr key={row.id}>
        <td>{row.title || row.name}<small>/{row.slug}</small></td>
        {type === 'jobs' && <td>{row.is_active ? 'Live' : 'Hidden'}</td>}
        <td><button aria-label="Edit" onClick={() => setEditing(row)}><i className="bi bi-pencil" /></button>
          <button aria-label="Delete" onClick={() => window.confirm(type === 'companies' ? 'Delete this company and all its jobs?' : 'Delete this item?') &&
            run(async () => { await resource.remove(row.slug); setPage(1) })}><i className="bi bi-trash" /></button></td>
      </tr>)}
    </tbody></table></div>}
    <div className="pager">
      <button disabled={!list.data?.previous} onClick={() => setPage(page - 1)}>Previous</button>
      <button disabled={!list.data?.next} onClick={() => setPage(page + 1)}>Next</button>
    </div>
  </>
}
