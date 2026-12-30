import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'
import Crud from './Crud.jsx'

const x = api.extras
const isAdmin = () => localStorage.getItem('fj_role') === 'admin'
const remove = resource => (i, run) => <button onClick={() => run(() => resource.remove(i.id))}>Remove</button>
const review = resource => (i, run) => isAdmin() && i.status === 'pending' && <>
  <button onClick={() => run(() => resource.update(i.id, { status: 'approved' }))}>Approve</button>{' '}
  <button onClick={() => run(() => resource.update(i.id, { status: 'rejected' }))}>Reject</button></>

export const Skills = () => <Crud title="Skills" resource={x.skills} fields={[['name', 'Skill'], ['level', 'Level']]}
  show={i => `${i.name}, ${i.level}`} actions={remove(x.skills)} />

export const References = () => <Crud title="References" resource={x.references}
  fields={[['name', 'Name'], ['relationship', 'Relationship'], ['email', 'Email', 'email'], ['phone', 'Phone']]}
  show={i => [i.name, i.relationship, i.email, i.phone].filter(Boolean).join(', ')} actions={remove(x.references)} />

export const Courses = () => <Crud title="Training and courses" resource={x.courses}
  fields={isAdmin() ? [['title', 'Course'], ['provider', 'Provider'], ['url', 'Link', 'url']] : []}
  show={i => <>{i.title}, {i.provider} {i.url && <a href={i.url} target="_blank" rel="noreferrer">Open</a>}</>}
  actions={isAdmin() ? remove(x.courses) : undefined} />

export const Plans = () => <Crud title="Subscription plans" resource={x.plans}
  fields={[['name', 'Plan name'], ['price', 'Price in KES', 'number'], ['days', 'Days', 'number']]}
  show={i => `${i.name}: KES ${i.price.toLocaleString()} for ${i.days} days`} actions={remove(x.plans)} />

export const Payments = () => <Crud title={isAdmin() ? 'Payments' : 'Billing and payment history'} resource={x.payments}
  load={() => fetchAll(x.plans)}
  fields={isAdmin() ? [] : [['plan', 'Plan', 'text', plans => plans.map(p => [p.id, `${p.name}, KES ${p.price}`])], ['reference', 'Payment reference, e.g. M-Pesa code']]}
  show={i => `${i.company_name}: ${i.plan_name}, KES ${i.amount}, ${i.reference}, ${i.status}, ${i.created_at.slice(0, 10)}`}
  actions={review(x.payments)} />

export const Verification = () => <Crud title="Company verification" resource={x.companyDocuments}
  fields={isAdmin() ? [] : [['title', 'Document name'], ['file', 'File', 'file']]}
  show={i => `${i.company_name}: ${i.title} (${i.status})`}
  actions={(i, run) => <><button onClick={() => run(async () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(await x.downloadCompanyDocument(i.id))
    link.download = i.title
    link.click()
  })}>Download</button>{' '}{review(x.companyDocuments)(i, run)}</>} />

export function Team() {
  const [version, setVersion] = useState(0)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => x.team(), `team-${version}`)
  if (!data) return <Status error={error} />
  const run = async task => { setFailed(''); try { await task(); setVersion(v => v + 1) } catch (err) { setFailed(err.message) } }
  const submit = e => {
    e.preventDefault()
    const form = e.target
    run(async () => { await x.addMember(Object.fromEntries(new FormData(form))); form.reset() })
  }
  return <>
    <PageHead title="Team members" sub="People who can use your company portal" />
    {failed && <div className="alert--danger" role="alert">{failed}</div>}
    <form className="card filters" onSubmit={submit}>
      <input name="email" type="email" placeholder="Work email" required />
      <input name="password" type="password" placeholder="Temporary password" autoComplete="new-password" required />
      <button className="btn">Add member</button>
    </form>
    {data.map(m => <div className="box u-mt-3" key={m.id}>{m.email}{' '}
      {m.you ? <span className="tag">You</span> : <button onClick={() => window.confirm(`Remove ${m.email}?`) && run(() => x.removeMember(m.id))}>Remove</button>}</div>)}
  </>
}

export function Analytics() {
  const { data, error } = useLoad(() => fetchAll(api.employer.applications), 'analytics')
  if (!data) return <Status error={error} />
  const share = list => data.length ? Math.round((data.filter(a => list.includes(a.status)).length / data.length) * 100) : 0
  const stages = { 'Reached shortlist or later': ['shortlisted', 'interview', 'offered', 'hired'], 'Reached interview or later': ['interview', 'offered', 'hired'],
    'Reached offer or later': ['offered', 'hired'], Hired: ['hired'], Rejected: ['rejected'] }
  return <>
    <PageHead title="Hiring analytics" sub={`Based on the current stage of ${data.length} applications`} />
    <div className="card card__body">{Object.entries(stages).map(([label, list]) => <div className="meter" key={label}>
      <p><span>{label}</span><strong>{share(list)}%</strong></p>
      <div className="progress"><span style={{ width: `${share(list)}%` }} /></div>
    </div>)}</div>
  </>
}

export function Roles() {
  const [version, setVersion] = useState(0)
  const { data, error } = useLoad(() => x.roles(), `roles-${version}`)
  if (!data) return <Status error={error} />
  const submit = id => async e => {
    e.preventDefault()
    try { await x.saveRole({ user: id, sections: new FormData(e.target).getAll('sections') }); setVersion(v => v + 1) }
    catch (err) { window.alert(err.message) }
  }
  return <>
    <PageHead title="Roles and permissions" sub="Tick nothing to give a staff member full access" />
    {data.staff.map(s => <form className="box u-mt-3" key={`${s.id}-${version}`} onSubmit={submit(s.id)}>
      <strong>{s.name}</strong>
      {data.sections.map(name => <label className="row" key={name}>
        <input type="checkbox" name="sections" value={name} defaultChecked={s.sections?.includes(name)} /> {name}</label>)}
      <button className="btn">Save</button>
    </form>)}
    {!data.staff.length && <div className="empty">No other staff accounts</div>}
  </>
}
