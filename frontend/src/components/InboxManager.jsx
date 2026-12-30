// src/components/InboxManager.jsx
import { useState } from 'react'
import useLoad from '../hooks/useLoad'
import Status from './Status.jsx'
import { api } from '../services/api'

export default function Inbox({ type, resource = api[type], cvBase, canDelete = true }) {
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const list = useLoad(() => resource.list({ page }), `${page}-${version}`)
  const run = async fn => { try { await fn(); setError(''); setVersion(v => v + 1) } catch (e) { setError(e.message) } }
  const download = a => run(async () => {
    const blob = await api.downloadCv(a.id, cvBase)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `cv-${a.id}.${blob.type.includes('pdf') ? 'pdf' : blob.type.includes('openxml') ? 'docx' : 'doc'}`
    link.click()
    URL.revokeObjectURL(link.href)
  })
  return <><h1 className="cap">{type}</h1>{error && <p className="error">{error}</p>}
    {!list.data ? <Status error={list.error} /> : <div className="scroll"><table><tbody>
      {list.data.results.map(x => <tr key={x.id}>
        <td>{x.full_name || x.name || x.company_name || x.email}<small>{x.job_title || x.subject || (x.company_name && `${x.email}, ${x.phone}`)}</small>{x.full_name && <small>{x.email}, {x.phone}</small>}
          {(x.cover_letter || x.message) && <details><summary>Read</summary><p className="pre">{x.cover_letter || x.message}</p></details>}</td>
        <td>{type === 'applications' && <><select aria-label="Status" value={x.status} onChange={e => run(() => resource.update(x.id, { status: e.target.value }))}>
            {['received', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'].map(s => <option key={s}>{s}</option>)}</select>{' '}
          <button onClick={() => download(x)}><i className="bi bi-download" /> CV</button></>}
          {type === 'employers' && <label><input type="checkbox" checked={x.is_approved} onChange={e => run(() => resource.update(x.id, { is_approved: e.target.checked }))} /> Approved</label>}
          {type === 'messages' && <label><input type="checkbox" checked={x.is_handled} onChange={e => run(() => api.messages.update(x.id, { is_handled: e.target.checked }))} /> Handled</label>}</td>
        <td>{canDelete && <button aria-label="Delete" onClick={() => window.confirm('Delete this item?') && run(async () => { await resource.remove(x.id); setPage(1) })}><i className="bi bi-trash" /></button>}</td>
      </tr>)}
    </tbody></table></div>}
    <div className="pager"><button disabled={!list.data?.previous} onClick={() => setPage(page - 1)}>Previous</button><button disabled={!list.data?.next} onClick={() => setPage(page + 1)}>Next</button></div>
  </>
}
