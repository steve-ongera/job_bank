// src/pages/Home.jsx
import { Fragment, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import Sidebar from '../../components/Sidebar.jsx'
import CompanyListing from '../../components/CompanyListing.jsx'
import AdSlot from '../../components/AdSlot.jsx'
import { api } from '../../services/api'

export default function Home() {
  const [params, setParams] = useSearchParams()
  const query = Object.fromEntries(params)
  const jobs = useLoad(() => api.listings(query), params.toString())
  const featured = useLoad(() => api.jobs.list({ featured: 1 }), 'featured')
  const page = Number(query.page || 1)
  useEffect(() => { document.title = 'AeroMarine | Aviation and marine jobs' }, [])
  return <>
    <div className="grid"><div>
      <section className="featured"><h2>Get interviews faster with featured jobs</h2><div className="two">
        {featured.data?.results.slice(0, 6).map(j => <Link key={j.id} to={`/jobs/${j.slug}`}><i className="bi bi-chevron-double-right" /> {j.title} at {j.company_name}</Link>)}
      </div><Link className="btn" to="/?featured=1">See all featured jobs</Link></section>
      <AdSlot placement="home_top" />
      <h1>{params.size ? 'Search results' : 'Latest aviation and marine jobs in Kenya'}</h1>
      {!jobs.data ? <Status error={jobs.error} /> : <>
        {jobs.data.results.map((g, i) => <Fragment key={g.company.id}>
          <CompanyListing group={g} />
          {i === 2 && <AdSlot placement="home_inline" />}
        </Fragment>)}
        {!jobs.data.count && <p className="note">No jobs match. <Link to="/">See all jobs</Link></p>}
        <div className="pager">{Array.from({ length: Math.ceil(jobs.data.count / 8) }, (_, i) =>
          <button key={i} className={page === i + 1 ? 'on' : ''} onClick={() => setParams({ ...query, page: i + 1 })}>{i + 1}</button>)}</div>
      </>}
    </div><div><Sidebar /><AdSlot placement="home_sidebar" /></div></div>
  </>
}
