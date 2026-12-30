// src/pages/employer/Dashboard.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, Stat, Avatar, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const CARDS = {
  'Jobs': ['briefcase', 'primary'],
  'Live jobs': ['broadcast', 'success'],
  'Applications': ['file-earmark-person', 'warning'],
  'Shortlisted': ['star', 'info'],
}
const STATUSES = ['received', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected']

const load = async () => {
  const [stats, jobs, applications] = await Promise.all([
    api.employer.stats(),
    fetchAll(api.employer.jobs),
    fetchAll(api.employer.applications),
  ])
  return { stats, jobs, applications }
}

export default function Dashboard() {
  const [version, setVersion] = useState(0)
  const { data, error } = useLoad(load, `employer-dashboard-${version}`)
  if (!data) return <Status error={error} />

  const { stats, jobs, applications } = data
  const perJob = jobs
    .map(j => ({ id: j.id, title: j.title, count: applications.filter(a => a.job === j.id).length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
  const peak = Math.max(1, ...perJob.map(j => j.count))
  const pipeline = STATUSES.map(s => [s, applications.filter(a => a.status === s).length])

  const today = new Date().toISOString().slice(0, 10)
  const closing = jobs
    .filter(j => j.is_active && j.deadline && j.deadline >= today)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 5)

  return <>
    <PageHead title="Overview" home="/employer" sub="Your hiring at a glance">
      <button onClick={() => setVersion(v => v + 1)}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      <Link className="btn" to="/employer/jobs"><i className="bi bi-plus-lg" /> Manage jobs</Link>
    </PageHead>

    <div className="stat-grid">
      {Object.entries(stats).map(([label, value]) =>
        <Stat key={label} label={label} value={value} icon={CARDS[label]?.[0] || 'bar-chart'} tone={CARDS[label]?.[1]} />)}
    </div>

    <div className="charts">
      <section className="card">
        <div className="card__head"><h2 className="card__title"><i className="bi bi-bar-chart" /> Applications by job</h2></div>
        <div className="card__body">
          {perJob.map(j => <div className="meter" key={j.id}>
            <p><span>{j.title}</span><b>{j.count}</b></p>
            <div className="progress"><span style={{ width: `${(j.count / peak) * 100}%` }} /></div>
          </div>)}
          {!perJob.length && <div className="empty"><i className="bi bi-briefcase" />No jobs posted yet</div>}
        </div>
      </section>
      <section className="card">
        <div className="card__head"><h2 className="card__title"><i className="bi bi-funnel" /> Pipeline</h2></div>
        <div className="card__body">
          {pipeline.map(([name, count]) => <p className="u-flex u-between" key={name}>
            <span className="badge--neutral">{name}</span><b>{count}</b>
          </p>)}
        </div>
      </section>
    </div>

    <section className="card u-mb-3">
      <div className="card__head"><h2 className="card__title"><i className="bi bi-alarm" /> Closing soon</h2></div>
      <div className="card__body">
        {closing.map(j => <p className="u-flex u-between" key={j.id}>
          <span>{j.title}</span>
          <span className="badge--warning">{new Date(j.deadline).toLocaleDateString('en-KE')}</span>
        </p>)}
        {!closing.length && <small>No upcoming deadlines</small>}
      </div>
    </section>

    <section className="card">
      <div className="card__head">
        <h2 className="card__title">Recent applicants</h2>
        <Link to="/employer/applications">View all</Link>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Applicant</th><th>Job</th><th>Applied</th><th>Status</th></tr></thead>
          <tbody>
            {applications.slice(0, 6).map(a => <tr key={a.id}>
              <td><div className="cell-user"><Avatar name={a.full_name} /> {a.full_name}</div></td>
              <td>{a.job_title}</td>
              <td>{new Date(a.created_at).toLocaleDateString('en-KE')}</td>
              <td><span className="badge--info">{a.status}</span></td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!applications.length && <div className="empty"><i className="bi bi-inbox" />No applications yet</div>}
    </section>
  </>
}