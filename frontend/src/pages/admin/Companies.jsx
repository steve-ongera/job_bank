// src/pages/admin/Companies.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import CompanyForm from '../../components/CompanyForm.jsx'
import CompanyLogo from '../../components/CompanyLogo.jsx'
import { PageHead, Pager, ConfirmDelete, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

const SIZE = 10

export default function Companies() {
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [sector, setSector] = useState('')
  const [verified, setVerified] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [failed, setFailed] = useState('')
  const { data, error } = useLoad(() => fetchAll(api.companies), `companies-${version}`)
  if (!data) return <Status error={error} />

  const rows = data.filter(c =>
    (!sector || c.sector === sector) &&
    (!verified || String(c.is_verified) === verified) &&
    `${c.name} ${c.city} ${c.email}`.toLowerCase().includes(q.toLowerCase()))
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / SIZE)))
  const reload = () => setVersion(v => v + 1)
  const search = value => {
    setQ(value)
    setPage(1)
  }

  const remove = async () => {
    setFailed('')
    try {
      await api.companies.remove(removing.slug)
      reload()
    } catch (err) {
      setFailed(err.message)
    }
    setRemoving(null)
  }

  const toggleVerified = async company => {
    setFailed('')
    try {
      await api.companies.update(company.slug, { is_verified: !company.is_verified })
      reload()
    } catch (err) {
      setFailed(err.message)
    }
  }

  return <>
    <PageHead title="Companies" sub="Employers listed on the website">
      <button onClick={reload}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      <button className="btn" onClick={() => setEditing({})}><i className="bi bi-plus-lg" /> Add company</button>
    </PageHead>
    {failed && <div className="alert--danger" role="alert">{failed}</div>}

    <section className="card">
      <div className="filters">
        <input placeholder="Search companies..." value={q} onChange={e => search(e.target.value)} />
        <select value={sector} onChange={e => { setSector(e.target.value); setPage(1) }}>
          <option value="">All sectors</option>
          <option value="aviation">Aviation</option>
          <option value="marine">Marine</option>
        </select>
        <select value={verified} onChange={e => { setVerified(e.target.value); setPage(1) }}>
          <option value="">Any verification</option>
          <option value="true">Verified</option>
          <option value="false">Not verified</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Company</th><th>Sector</th><th>City</th><th>Contact</th><th>Verified</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * SIZE, current * SIZE).map(row => <tr key={row.id}>
              <td><div className="cell-user"><CompanyLogo src={row.logo} name={row.name} size={32} /> {row.name}</div></td>
              <td><span className="badge--info cap">{row.sector || '-'}</span></td>
              <td>{row.city || '-'}</td>
              <td>{row.email || '-'}<small>{row.phone}</small></td>
              <td><span className={row.is_verified ? 'badge--success' : 'badge--neutral'}>{row.is_verified ? 'Verified' : 'Not verified'}</span></td>
              <td>
                <div className="row-actions">
                  <Link className="portal__icon" aria-label="View on website" to={`/companies/${row.slug}`}>
                    <i className="bi bi-eye" />
                  </Link>
                  <button
                    aria-label={row.is_verified ? 'Remove verification' : 'Verify company'}
                    title={row.is_verified ? 'Remove verification' : 'Verify company'}
                    onClick={() => toggleVerified(row)}
                  >
                    <i className={`bi bi-${row.is_verified ? 'patch-check-fill' : 'patch-check'}`} />
                  </button>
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

    <CompanyForm
      item={editing}
      onClose={() => setEditing(null)}
      onSaved={() => { setEditing(null); reload() }}
    />
    <ConfirmDelete item={removing} text={`Delete ${removing?.name} and all its jobs?`} onCancel={() => setRemoving(null)} onConfirm={remove} />
  </>
}