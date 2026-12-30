// src/pages/admin/Articles.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import ResourceForm from '../../components/ResourceForm.jsx'
import { PageHead, Pager, ConfirmDelete, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 10

export default function Articles() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [order, setOrder] = useState('newest')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.articles), `articles-${version}`)
  if (!data) return <Status error={error} />

  const rows = data
    .filter(a => `${a.title} ${a.body}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => order === 'title'
      ? a.title.localeCompare(b.title)
      : new Date(b.created_at) - new Date(a.created_at))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))
  const reload = () => setVersion(v => v + 1)
  const search = value => {
    setQ(value)
    setPage(1)
  }

  const remove = async () => {
    setFailed('')
    try {
      await api.articles.remove(removing.slug)
      reload()
    } catch (err) {
      setFailed(err.message)
    }
    setRemoving(null)
  }

  return <>
    <PageHead title="Articles" sub="Career advice published on the website">
      <button onClick={reload}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      <button className="btn" onClick={() => setEditing({})}><i className="bi bi-plus-lg" /> Write article</button>
    </PageHead>
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card">
      <div className="filters">
        <input placeholder="Search articles..." value={q} onChange={e => search(e.target.value)} />
        <select value={order} onChange={e => setOrder(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="title">Title A to Z</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Title</th><th>Preview</th><th>Words</th><th>Published</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * SIZE, current * SIZE).map(row => <tr key={row.id}>
              <td><b>{row.title}</b><small>/{row.slug}</small></td>
              <td>{row.body.slice(0, 70)}{row.body.length > 70 && '…'}</td>
              <td>{row.body.trim().split(/\s+/).length}</td>
              <td>{new Date(row.created_at).toLocaleDateString('en-KE')}</td>
              <td>
                <div className="row-actions">
                  <Link className="portal__icon" aria-label="View on website" to={`/career-advice/${row.slug}`}>
                    <i className="bi bi-eye" />
                  </Link>
                  <button aria-label="Edit" onClick={() => setEditing(row)}>
                    <i className="bi bi-pencil" />
                  </button>
                  <button aria-label="Delete" onClick={() => setRemoving(row)}>
                    <i className="bi bi-trash" />
                  </button>
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty"><i className="bi bi-inbox" />Nothing to show</div>}
      <Pager page={current} total={rows.length} size={SIZE} onPage={setPage} />
    </section>

    <ResourceForm
      type="articles"
      resource={api.articles}
      item={editing}
      onClose={() => setEditing(null)}
      onSaved={() => { setEditing(null); reload() }}
    />
    <ConfirmDelete item={removing} text={`Delete the article ${removing?.title}?`} onCancel={() => setRemoving(null)} onConfirm={remove} />
  </>
}