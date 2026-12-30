import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const titles = { category: 'Job categories', specialisation: 'Specialisations', location: 'Locations' }

export default function Lookups({ kind }) {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.setup.lookups), `lookups-${kind}-${version}`)
  if (!data) return <Status error={error} />
  const run = async task => {
    setFailed('')
    try { await task(); setVersion(v => v + 1) } catch (err) { setFailed(err.message) }
  }
  const submit = e => {
    e.preventDefault()
    const form = e.target
    run(async () => { await api.setup.lookups.create({ kind, name: form.name.value.trim() }); form.reset() })
  }

  return <>
    <PageHead title={titles[kind]} sub="Standard list for the platform" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}
    <form className="card filters" onSubmit={submit}><input name="name" placeholder="Name" required /><button className="btn">Add</button></form>
    <div className="table-wrap u-mt-3"><table><tbody>
      {data.filter(i => i.kind === kind).map(i => <tr key={i.id}>
        <td>{i.is_active ? i.name : <s>{i.name}</s>}</td>
        <td><button onClick={() => run(() => api.setup.lookups.update(i.id, { is_active: !i.is_active }))}>{i.is_active ? 'Hide' : 'Show'}</button>{' '}
          <button onClick={() => window.confirm(`Delete ${i.name}?`) && run(() => api.setup.lookups.remove(i.id))}>Delete</button></td>
      </tr>)}
    </tbody></table></div>
  </>
}
