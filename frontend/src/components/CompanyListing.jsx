// src/components/CompanyListing.jsx
import { Link } from 'react-router-dom'
import CompanyLogo from './CompanyLogo.jsx'
import formatDate from '../utils/formatDate'

// One vacancy: "Position at Company". Several: a recruitment announcement.
function headline(company, jobs) {
  const name = company.name
  if (jobs.length === 1) {
    const { title } = jobs[0]
    return title.toLowerCase().includes(name.toLowerCase()) ? title : `${title} at ${name}`
  }
  const all = pattern => jobs.every(j => pattern.test(j.title))
  if (all(/\b(intern|interns|internship|attachment|attach[ée])\b/i)) return `Internship Opportunities at ${name}`
  if (all(/\b(graduate|trainee)\b/i)) return `Graduate Trainee Recruitment at ${name}`
  if (jobs.length >= 10) return `Mass Recruitment at ${name}`
  if (jobs.length >= 5) return `Ongoing Recruitment at ${name}`
  return `Career Opportunities at ${name}`
}

export default function CompanyListing({ group: { company, jobs, latest } }) {
  const single = jobs.length === 1
  const about = company.about || ''

  return <article className="listing">
    <CompanyLogo src={company.logo} name={company.name} />
    <div>
      <h3>
        <Link to={single ? `/jobs/${jobs[0].slug}` : `/companies/${company.slug}`}>{headline(company, jobs)}</Link>
      </h3>
      {about && <p>{about.length > 190 ? `${about.slice(0, 190).trimEnd()}…` : about}</p>}
      <span className="when"><i className="bi bi-calendar3" /> {formatDate(latest)}</span>
      {!single && <ul>
        {jobs.map(j => <li key={j.id}>
          <i className="bi bi-chevron-double-right" />
          <Link to={`/jobs/${j.slug}`}>{j.title}</Link>
        </li>)}
      </ul>}
    </div>
  </article>
}