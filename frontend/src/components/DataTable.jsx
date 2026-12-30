const title = key => key.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())

export default function DataTable({ rows, columns, render = {}, empty = 'Nothing to show yet.' }) {
  if (!rows?.length) return <p className="note">{empty}</p>
  const keys = columns || Object.keys(rows[0])
  return (
    <div className="table-wrap"><table className="data">
      <thead><tr>{keys.map(k => <th key={k}>{title(k)}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={r.id ?? i}>
        {keys.map(k => <td key={k}>{render[k] ? render[k](r) : String(r[k] ?? '')}</td>)}
      </tr>)}</tbody>
    </table></div>
  )
}

export function Cards({ values }) {
  return <div className="cards">{Object.entries(values).map(([k, v]) =>
    <div className="card-stat" key={k}><strong>{v.toLocaleString()}</strong><span>{k}</span></div>)}</div>
}

export function Pager({ data, page, onPage }) {
  return (data.previous || data.next) && <div className="pager">
    <button disabled={!data.previous} onClick={() => onPage(page - 1)}>Previous</button>
    <span> Page {page} </span>
    <button disabled={!data.next} onClick={() => onPage(page + 1)}>Next</button>
  </div>
}

export const when = value => value ? new Date(value).toLocaleString('en-KE') : ''
