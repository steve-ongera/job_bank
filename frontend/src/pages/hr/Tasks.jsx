import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead, fetchAll } from '../../components/ui.jsx'
import { api } from '../../services/api'

export default function Tasks() {
  const [version, setVersion] = useState(0)
  const { data, error } = useLoad(() => fetchAll(api.tools.tasks), `tasks-${version}`)
  if (!data) return <Status error={error} />
  const run = async task => { try { await task(); setVersion(v => v + 1) } catch (err) { window.alert(err.message) } }
  const submit = e => {
    e.preventDefault()
    const form = e.target
    run(async () => { await api.tools.tasks.create(Object.fromEntries(new FormData(form))); form.reset() })
  }

  return <>
    <PageHead title="Tasks and reminders" sub="Your follow-ups" />
    <form className="card filters" onSubmit={submit}>
      <input name="title" placeholder="Task" required /><input name="due_date" type="date" aria-label="Due date" required />
      <button className="btn">Add task</button>
    </form>
    {data.map(t => <div className="box u-mt-3" key={t.id}>
      <label className="row"><input type="checkbox" checked={t.done} onChange={() => run(() => api.tools.tasks.update(t.id, { done: !t.done }))} />
        {t.done ? <s>{t.title}</s> : t.title} <small>Due {t.due_date}</small></label>
      <button onClick={() => run(() => api.tools.tasks.remove(t.id))}>Delete</button>
    </div>)}
    {!data.length && <div className="empty">No tasks yet</div>}
  </>
}
