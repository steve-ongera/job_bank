// Job list on the left, details and apply on the right
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, Pager, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 15
const pay = j => j.salary_min || j.salary_max
  ? `${j.currency} ${[j.salary_min, j.salary_max].filter(Boolean).map(n => n.toLocaleString()).join(' - ')}` : ''

export default function Jobs({ mode = 'all' }) {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [version, setVersion] = useState(0)
  const [what, setWhat] = useState('')
  const [where, setWhere] = useState('')
  const [page, setPage] = useState(1)
  const [letter, setLetter] = useState('')
  const [message, setMessage] = useState('')
  const [hidden, setHidden] = useState(() => JSON.parse(localStorage.getItem('fj_hidden_jobs') || '[]'))
  const { data, error } = useLoad(
    () => Promise.all([fetchAll(api.jobs), fetchAll(api.seeker.saved), api.seeker.matches()]), `jobs-${mode}-${version}`)
  if (!data) return <Status error={error} />
  const [jobs, saved, me] = data
  const savedId = new Map(saved.map(s => [s.job, s.id]))

  let rows = jobs.filter(j => !hidden.includes(j.id) &&
    `${j.title} ${j.company_name}`.toLowerCase().includes(what.toLowerCase()) && j.location.toLowerCase().includes(where.toLowerCase()))
  if (mode === 'saved') rows = rows.filter(j => savedId.has(j.id))
  if (mode === 'recommended') rows = me.recommended.map(id => rows.find(j => j.id === id)).filter(Boolean)
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))
  const shown = rows.slice((current - 1) * SIZE, current * SIZE)
  const job = jobs.find(j => j.slug === slug) || shown[0]
  const base = { all: '/seeker/jobs', saved: '/seeker/saved', recommended: '/seeker/recommended' }[mode]

  const run = async task => {
    setMessage('')
    try { await task(); setVersion(v => v + 1) } catch (err) { setMessage(err.message) }
  }
  const toggle = j => run(() => savedId.has(j.id) ? api.seeker.saved.remove(savedId.get(j.id)) : api.seeker.saved.create({ job: j.id }))
  const hide = j => {
    const next = [...hidden, j.id]
    localStorage.setItem('fj_hidden_jobs', JSON.stringify(next))
    setHidden(next)
    if (j.slug === slug) navigate(base)
  }
  const apply = () => run(async () => { await api.seeker.apply(job.slug, { cover_letter: letter }); setLetter(''); setMessage('Application sent') })

  return <>
    <PageHead title={{ all: 'Browse jobs', saved: 'Saved jobs', recommended: 'Recommended jobs' }[mode]} sub={`${rows.length} jobs`} />
    <div className="card filters">
      <input aria-label="What" placeholder="What: job title or company" value={what} onChange={e => { setWhat(e.target.value); setPage(1) }} />
      <input aria-label="Where" placeholder="Where: city or location" value={where} onChange={e => { setWhere(e.target.value); setPage(1) }} />
    </div>
    <div className="u-mt-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12, alignItems: 'start' }}>
      <div>
        {shown.map(j => <div className={`box u-mb-3 ${job?.id === j.id ? 'u-border-primary' : ''}`} key={j.id}
          onClick={() => { setMessage(''); navigate(`${base}/${j.slug}`) }} style={{ cursor: 'pointer' }}>
          <div className="u-flex u-between u-gap-2">
            <div><h2><Link to={`${base}/${j.slug}`}>{j.title}</Link></h2><p>{j.company_name}<br />{j.location}</p>
              {pay(j) && <span className="tag">{pay(j)}</span>}</div>
            <div className="u-flex u-col u-gap-2" onClick={e => e.stopPropagation()}>
              <button aria-label={savedId.has(j.id) ? 'Unsave' : 'Save'} onClick={() => toggle(j)}><i className={`bi bi-bookmark${savedId.has(j.id) ? '-fill' : ''}`} /></button>
              <button aria-label="Not interested" title="Not interested" onClick={() => hide(j)}><i className="bi bi-hand-thumbs-down" /></button>
            </div>
          </div>
        </div>)}
        {!rows.length && <div className="empty">No jobs found</div>}
        <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
      </div>
      {job && <article className="card card__body" style={{ position: 'sticky', top: 60, maxHeight: '80vh', overflowY: 'auto' }}>
        <h1>{job.title}</h1>
        <p>{job.company_name}, {job.location}<br />{[job.job_type, pay(job)].filter(Boolean).join(', ')}</p>
        {message && <p role="status"><strong>{message}</strong></p>}
        {me.applied.includes(job.id) ? <p><span className="tag">Applied</span></p>
          : me.completion < 100 ? <div className="alert--warning">Your profile is {me.completion}% complete. Add: {me.missing.join(', ')}. <Link to="/seeker/profile">Complete profile</Link></div>
          : <>
            <textarea className="u-full" aria-label="Cover letter" placeholder="Cover letter (optional)" value={letter} onChange={e => setLetter(e.target.value)} />
            <button className="btn u-mt-2" onClick={apply}>Apply now</button>
          </>}
        {[['Description', job.description], ['Responsibilities', job.responsibilities], ['Requirements', job.requirements], ['Benefits', job.benefits]]
          .map(([title, text]) => text && <section key={title}><h3 className="u-mt-4">{title}</h3><p className="pre">{text}</p></section>)}
      </article>}
    </div>
  </>
}
