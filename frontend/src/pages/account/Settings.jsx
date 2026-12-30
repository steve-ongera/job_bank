import { useState } from 'react'
import useLoad from '../../hooks/useLoad'
import Status from '../../components/Status.jsx'
import { PageHead } from '../../components/ui.jsx'
import { api, token } from '../../services/api'

export default function Settings() {
  const [message, setMessage] = useState('')
  const { data, error } = useLoad(() => api.account.get(), 'account')
  if (!data) return <Status error={error} />

  const handle = task => async e => {
    e.preventDefault()
    setMessage('')
    const form = e.target
    try { setMessage(await task(Object.fromEntries(new FormData(form)), form)) }
    catch (err) { setMessage(err.message) }
  }
  const saveProfile = handle(async (body, form) => {
    if (form.open_to_work) body.open_to_work = form.open_to_work.checked
    if (form.searchable) body.searchable = form.searchable.checked
    await api.account.save(body)
    return 'Saved'
  })
  const changePassword = handle(async (body, form) => {
    token.set((await api.account.password(body)).token)
    form.reset()
    return 'Password changed'
  })
  const close = handle(async body => {
    if (!window.confirm('Close your account? You will not be able to sign in.')) return ''
    await api.account.close(body)
    token.clear()
    location.assign('/')
    return ''
  })

  return <>
    <PageHead title="Account settings" sub={data.email} />
    {message && <p role="status">{message}</p>}
    <form className="card card__body form-grid" onSubmit={saveProfile}>
      <label className="field">First name<input name="first_name" defaultValue={data.first_name} /></label>
      <label className="field">Last name<input name="last_name" defaultValue={data.last_name} /></label>
      {data.open_to_work !== null && <label className="row span-2">
        <input name="open_to_work" type="checkbox" defaultChecked={data.open_to_work} /> I am open to work</label>}
      {data.searchable !== null && <label className="row span-2">
        <input name="searchable" type="checkbox" defaultChecked={data.searchable} /> Let recruiters find my name, headline, city, experience and licences</label>}
      <button className="btn">Save</button>
    </form>
    <form className="card card__body form-grid u-mt-3" onSubmit={changePassword}>
      <label className="field">Current password<input name="current" type="password" autoComplete="current-password" required /></label>
      <label className="field">New password<input name="new" type="password" autoComplete="new-password" required /></label>
      <button className="btn">Change password</button>
    </form>
    {data.open_to_work !== null && <form className="card card__body u-mt-3" onSubmit={close}>
      <label className="field">Password<input name="password" type="password" required /></label>
      <button className="u-mt-3">Close my account</button>
    </form>}
  </>
}
