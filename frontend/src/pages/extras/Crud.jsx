// One list-and-form page used by several screens
import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'

export default function Crud({ title, resource, fields = [], load, show, actions }) {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => Promise.all([fetchAll(resource), load ? load() : null]), `${title}-${version}`)
  if (!data) return <Status error={error} />
  const [items, extra] = data
  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) } catch (err) { setFailed(err.message) }
  }
  const submit = e => {
    e.preventDefault()
    const form = e.target, body = new FormData(form)
    const hasFile = fields.some(f => f[2] === 'file')
    run(async () => { await resource.create(hasFile ? body : Object.fromEntries(body)); form.reset() })
  }

  return <>
    <PageHead title={title} />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}
    {fields.length > 0 && <form className="card filters" onSubmit={submit}>
      {fields.map(([name, label, type = 'text', options]) => options
        ? <select key={name} name={name} aria-label={label} required>{options(extra).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        : <input key={name} name={name} type={type} placeholder={label} aria-label={label} required={!['url', 'email', 'phone'].includes(name)} />)}
      <button className="btn">Add</button>
    </form>}
    {items.map(item => <div className="box u-mt-3" key={item.id}>{show(item)} {actions?.(item, run)}</div>)}
    {!items.length && <div className="empty">Nothing here yet</div>}
  </>
}
