import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Candidates() {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const { data, error } = useLoad(() => api.tools.candidates(term), `candidates-${term}`)
  if (!data) return <Status error={error} />

  return <>
    <PageHead title="Candidate database" sub="Job seekers who chose to be found" />
    <form className="card filters" onSubmit={e => { e.preventDefault(); setTerm(q) }}>
      <input placeholder="Name, headline, city or licence" value={q} onChange={e => setQ(e.target.value)} />
      <button className="btn">Search</button>
    </form>
    {data.map(c => <div className="box u-mt-3" key={c.id}>
      <h2>{c.name}</h2>
      <p>{[c.headline, c.city, c.sector, `${c.years} yrs`].filter(Boolean).join(', ')}</p>
      {c.licences.map(l => <span className="tag" key={l}>{l}</span>)}
    </div>)}
    {!data.length && <div className="empty">No candidates found</div>}
  </>
}
