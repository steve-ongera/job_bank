import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Messages() {
  const [version, setVersion] = useState(0)
  const [to, setTo] = useState('')
  const [body, setBody] = useState('')
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => api.inbox.get(), `inbox-${version}`)
  if (!data) return <Status error={error} />
  const thread = data.messages.filter(m => String(m.with) === to).reverse()

  const send = async e => {
    e.preventDefault()
    setFailed('')
    try { await api.inbox.send({ to, body }); setBody(''); setVersion(v => v + 1) }
    catch (err) { setFailed(err.message) }
  }

  return <>
    <PageHead title="Inbox" sub="Messages with people connected to your jobs" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}
    <div className="card filters">
      <select value={to} aria-label="Contact" onChange={e => setTo(e.target.value)}>
        <option value="">Choose a contact</option>
        {data.contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <button onClick={() => setVersion(v => v + 1)}>Refresh</button>
    </div>
    {to && <>
      {thread.map(m => <div className="box u-mt-3" key={m.id}>
        <strong>{m.mine ? 'You' : 'Them'}</strong> <small>{new Date(m.at).toLocaleString('en-KE')}</small>
        <p className="pre">{m.body}</p>
      </div>)}
      <form className="card card__body u-mt-3" onSubmit={send}>
        <textarea className="u-full" aria-label="Message" maxLength={4000} required value={body} onChange={e => setBody(e.target.value)} />
        <button className="btn u-mt-3">Send</button>
      </form>
    </>}
  </>
}
