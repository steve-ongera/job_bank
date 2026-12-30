// src/components/Directory.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLoad from '../hooks/useLoad'
import Status from './Status.jsx'
import Page from './Page.jsx'
import { api } from '../services/api'

export default function Directory({ type, title, base }) {
  const [page, setPage] = useState(1)
  const { data, error } = useLoad(() => api[type].list({ page }), type + page)
  return <Page title={title}>{!data ? <Status error={error} /> : <>
    {data.results.map(x => <article className="job" key={x.id}><div><h3><Link to={`${base}/${x.slug}`}>{x.name || x.title}</Link></h3><p>{(x.about || x.body || '').slice(0, 160)}</p></div></article>)}
    <div className="pager"><button disabled={!data.previous} onClick={() => setPage(page - 1)}>Previous</button><button disabled={!data.next} onClick={() => setPage(page + 1)}>Next</button></div>
  </>}</Page>
}
