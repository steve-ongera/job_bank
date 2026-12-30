// src/components/JobRow.jsx
import { Link } from 'react-router-dom'
import date from '../utils/formatDate'

const JobRow = ({ job }) => <article className="job">
  <span className="mark"><i className={`bi ${job.sector === 'marine' ? 'bi-water' : 'bi-airplane'}`} /></span>
  <div>
    <h3><Link to={`/jobs/${job.slug}`}>{job.title} at {job.company_name}</Link></h3>
    <p>{job.description.slice(0, 150)}…</p>
    <small><i className="bi bi-calendar3" /> {date(job.created_at)} <i className="bi bi-geo-alt" /> {job.location}{job.featured && <b className="tag">Featured</b>}</small>
  </div>
</article>

export default JobRow
