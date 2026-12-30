// src/components/DetailView.jsx
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import date from '../utils/formatDate'
import useLoad from '../hooks/useLoad'
import Status from './Status.jsx'
import Sidebar from './Sidebar.jsx'
import { api } from '../services/api'

export default function DetailView({ type }) {
  const { slug } = useParams()
  const { data, error } = useLoad(() => api[type].get(slug), type + slug)
  useEffect(() => { if (data) document.title = `${data.title} | AeroMarine` }, [data])
  return <><div className="grid"><div>
    {!data ? <Status error={error} /> : <article className="detail">
      <h1>{data.title}</h1>
      {data.company_name && <p><b>{data.company_name}</b>, {data.location}. {data.field}, {data.job_type}. Posted {date(data.created_at)}.</p>}
      <p className="pre">{data.description || data.body}</p>
      {[['Responsibilities', data.responsibilities], ['Requirements', data.requirements], ['Benefits', data.benefits]].map(([h, t]) => t && <section key={h}><h2>{h}</h2><p className="pre">{t}</p></section>)}
      {data.deadline && <p>Apply by {date(data.deadline)}.</p>}
      {type === 'jobs' && <Link className="btn" to={`/jobs/${data.slug}/apply`}>Apply now</Link>}
    </article>}
  </div><Sidebar /></div></>
}
