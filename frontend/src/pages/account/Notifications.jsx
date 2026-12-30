import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Notifications() {
  const [version, setVersion] = useState(0)
  const { data, error } = useLoad(() => api.account.notifications(), `notifications-${version}`)
  if (!data) return <Status error={error} />
  const readAll = async () => { await api.account.readAll(); setVersion(v => v + 1) }

  return <>
    <PageHead title="Notifications" sub={`${data.filter(n => !n.is_read).length} unread`} />
    <button onClick={readAll}>Mark all as read</button>
    {data.map(n => <div className="box u-mt-3" key={n.id}>
      {n.is_read ? n.title : <strong>{n.title}</strong>}
      <small className="u-block">{new Date(n.created_at).toLocaleString('en-KE')}</small>
    </div>)}
    {!data.length && <div className="empty">No notifications yet</div>}
  </>
}
