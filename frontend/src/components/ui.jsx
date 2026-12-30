// src/components/ui.jsx: shared portal pieces
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

// The API is paginated, so collect every page for tables and charts.
export async function fetchAll(resource) {
  const rows = []
  for (let page = 1; page <= 100; page++) {
    const data = await resource.list({ page })
    if (Array.isArray(data)) return data
    rows.push(...data.results)
    if (!data.next) break
  }
  return rows
}

export function PageHead({ title, sub, home = '/admin', children }) {
  return <>
    <div className="breadcrumbs"><Link to={home}>Dashboard</Link><span>{title}</span></div>
    <div className="page-head">
      <div><h1>{title}</h1><p className="page-sub">{sub}</p></div>
      <div className="u-flex u-gap-2">{children}</div>
    </div>
  </>
}

export function Stat({ label, value, icon, tone = 'primary' }) {
  return <div className={`stat stat--${tone}`}>
    <span className="stat__label">{label}</span>
    <span className="stat__icon"><i className={`bi bi-${icon}`} /></span>
    <span className="stat__value">{value}</span>
  </div>
}

export function Pager({ page, total, size, onPage }) {
  const pages = Math.max(1, Math.ceil(total / size))
  return <div className="pagination">
    <span>Page {Math.min(page, pages)} of {pages} ({total} records)</span>
    <div className="u-flex u-gap-2">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  </div>
}

// Downloads a CV blob with the right file extension.
export function saveCv(blob, name) {
  const ext = blob.type.includes('pdf') ? 'pdf' : blob.type.includes('openxml') ? 'docx' : 'doc'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `CV-${name}.${ext}`
  link.click()
  URL.revokeObjectURL(link.href)
}

export const Avatar = ({ name = '' }) =>
  <span className="avatar">{name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}</span>

// Renders nothing until a page sets an item to delete.
export function ConfirmDelete({ item, ...props }) {
  return item ? <DeleteDialog {...props} /> : null
}

function DeleteDialog({ text, onConfirm, onCancel }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])

  async function handleDelete() {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
    } catch (e) {
      setError(e.message || 'Delete failed')
    } finally {
      setBusy(false)
    }
  }

  return <dialog ref={ref} onCancel={e => { e.preventDefault(); if (!busy) onCancel() }}>
    <h2>Confirm delete</h2>
    <p>{text} This cannot be undone.</p>
    {error && <p role="alert">{error}</p>}
    <div className="u-flex u-gap-2">
      <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>
      <button type="button" disabled={busy} onClick={handleDelete}>
        {busy ? 'Deleting…' : 'Delete'}
      </button>
    </div>
  </dialog>
}