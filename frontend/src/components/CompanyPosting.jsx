// src/components/CompanyPosting.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import useLoad from '../hooks/useLoad'
import formatDate from '../utils/formatDate'
import SendForm from './SendForm'

const levels = { certificate: 'Certificate', diploma: 'Diploma', degree: 'Degree', masters: 'Masters or higher' }
const jump = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

function Actions({ title }) {
  const key = `saved:${location.pathname}`
  const [saved, setSaved] = useState(() => localStorage.getItem(key) === '1')
  const [copied, setCopied] = useState(false)
  const save = () => { saved ? localStorage.removeItem(key) : localStorage.setItem(key, '1'); setSaved(!saved) }
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, url: location.href })
      else { await navigator.clipboard.writeText(location.href); setCopied(true) }
    } catch { /* share cancelled */ }
  }
  return <div className="actions">
    <button onClick={save}><i className={`bi bi-bookmark${saved ? '-fill' : ''}`} /> {saved ? 'Saved' : 'Save'}</button>
    <button onClick={share}><i className="bi bi-share" /> {copied ? 'Link copied' : 'Share'}</button>
  </div>
}

function JobSection({ job }) {
  const rows = [['Job type', job.job_type], ['Qualification', levels[job.education_level]], ['Experience', `${job.min_experience_years} years`],
    ['Location', job.location], ['Job field', job.field], ['Deadline', job.deadline && formatDate(job.deadline)]]
  return <section className="role" id={job.slug}>
    <h2><Link to={`/jobs/${job.slug}`}>{job.title}</Link></h2>
    <dl>{rows.map(([k, v]) => v && <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <p>{job.description}</p>
    {[['Key responsibilities', job.responsibilities], ['Key requirements', job.requirements], ['Benefits', job.benefits]].map(([h, text]) =>
      text && <div key={h}><h3>{h}:</h3><ul>{text.split('\n').filter(Boolean).map((t, i) => <li key={i}>{t}</li>)}</ul></div>)}
    <button className="linklike" onClick={() => jump('apply')}>go to method of application »</button>
  </section>
}

export default function CompanyPosting({ company, jobs, current }) {
  const shown = current ? [current] : jobs
  const title = current ? `${current.title} at ${company.name}` : `Fresh jobs at ${company.name}`
  const featured = useLoad(() => api.jobs.list({ featured: 1 }), 'featured')
  const advice = useLoad(() => api.articles.list(), 'advice')
  return <div className="grid"><article>
    <h1>{title}</h1>
    {shown[0] && <p className="meta"><i className="bi bi-calendar3" /> Posted on {formatDate(shown[0].created_at)} <Link to={`/companies/${company.slug}`}>View jobs at {company.name}</Link></p>}
    <Actions title={title} />
    <div className="box sub"><p>Get new jobs by email</p><SendForm send={api.subscribers.create} done="You are subscribed." label="Subscribe"><input name="email" type="email" required placeholder="Type your email here" aria-label="Email" /></SendForm></div>
    <p>{company.about}</p>
    <nav className="contents"><h3>Contents</h3><ol>{jobs.map(j => <li key={j.id}>
      {current ? <Link to={`/jobs/${j.slug}`} aria-current={j.id === current.id ? 'page' : undefined}>{j.title}</Link>
        : <button className="linklike" onClick={() => jump(j.slug)}>{j.title}</button>}</li>)}</ol>
      <button className="linklike" onClick={() => jump('apply')}>Method of application</button></nav>
    {shown.map(j => <JobSection key={j.id} job={j} />)}
    <section id="apply" className="role"><h2>Method of application</h2>
      <p>Apply online with your CV. Choose a role:</p>
      <ul>{shown.map(j => <li key={j.id}><Link to={`/jobs/${j.slug}/apply`}>Apply for {j.title}</Link></li>)}</ul>
    </section>
  </article>
  <aside>
    <section className="box"><h3>Featured jobs</h3>{featured.data?.results.map(j => <p key={j.id}><Link to={`/jobs/${j.slug}`}>{j.title}</Link><br /><small>{j.company_name}</small></p>)}<Link to="/?featured=1">See all featured jobs</Link></section>
    <section className="box"><h3>Career advice</h3>{advice.data?.results.map(a => <Link className="article" key={a.id} to={`/career-advice/${a.slug}`}>{a.title}</Link>)}</section>
  </aside></div>
}
