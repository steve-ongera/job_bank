// src/pages/website/Apply.jsx
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import ApplyForm from '../../components/ApplyForm.jsx'
import { api, token } from '../../services/api'

export default function Apply() {
  const { slug } = useParams()
  const [sent, setSent] = useState(false)
  const { data: job, error } = useLoad(() => api.jobs.get(slug), `apply-${slug}`)
  if (token.get() && localStorage.getItem('fj_role') === 'seeker') return <Navigate to={`/seeker/jobs/${slug}`} replace />
  if (!job) return <Status error={error} />

  return <div className="wrap" style={{ maxWidth: 640, marginBlock: 24 }}>
    <p><Link to={`/jobs/${slug}`}>Back to the job</Link></p>
    <h1>{job.title}</h1>
    <p>{job.company_name}, {job.location}</p>
    {sent ? <div className="box alert">Your application has been sent.</div>
      : <ApplyForm job={job} onDone={() => setSent(true)} />}
  </div>
}
