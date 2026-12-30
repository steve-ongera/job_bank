// src/components/Sidebar.jsx
import { Link } from 'react-router-dom'
import useLoad from '../hooks/useLoad'
import Box from './Box.jsx'
import SendForm from './SendForm.jsx'
import { api } from '../services/api'

export default function Sidebar() {
  const { data } = useLoad(() => api.articles.list(), 'side')
  const links = (title, key, items) => <Box title={title}><div className="two">
    {items.map(([label, value]) => <Link key={label} to={`/?${new URLSearchParams({ [key]: value })}`}>{label}</Link>)}
  </div></Box>
  const same = a => a.map(x => [x, x])
  return <aside>
    <section className="box alert"><h3>Subscribe to job alerts</h3><SendForm send={api.subscribers.create} done="You are subscribed." label="Subscribe"><input name="email" type="email" required placeholder="Enter your email" aria-label="Email" /></SendForm></section>
    {links('Jobs by date', 'days', [['Today', 1], ['This week', 7], ['This month', 30]])}
    {links('Jobs by location', 'location', same(['Nairobi', 'Mombasa', 'Kisumu', 'Eldoret', 'Lamu']))}
    {links('Jobs by field', 'field', same(['Flight operations', 'Cabin services', 'Engineering', 'Ground operations', 'Deck operations', 'Subsea', 'Logistics']))}
    {links('Jobs by type', 'job_type', same(['Full time', 'Part time', 'Contract']))}
    <Box title="Career advice">{data?.results.map(a => <Link className="article" key={a.id} to={`/career-advice/${a.slug}`}>{a.title}</Link>)}</Box>
  </aside>
}
