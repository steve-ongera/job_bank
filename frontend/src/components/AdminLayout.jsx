// src/components/AdminLayout.jsx
import PortalLayout from './PortalLayout'

const links = [
  ['', 'speedometer2', 'Dashboard'],
  ['reports', 'bar-chart', 'Reports'],
  ['messages', 'chat-square-text', 'Messages'],
  { title: 'Recruitment', items: [
    ['jobs', 'briefcase', 'Jobs'],
    ['applications', 'file-earmark-person', 'Applications'],
    ['companies', 'building', 'Companies'],
    ['employers', 'people', 'Employers'],
  ] },
  { title: 'Content', items: [
    ['articles', 'newspaper', 'Articles'],
    ['subscribers', 'bell', 'Subscribers'],
    ['occasions', 'stars', 'Occasions'],
  ] },
  { title: 'Revenue', items: [
    ['ads', 'megaphone', 'Ads'],
  ] },
  { title: 'Security', items: [
    ['security', 'shield-lock', 'Monitoring'],
    ['users', 'person-gear', 'Accounts'],
    ['audit', 'journal-text', 'Audit logs'],
  ] },
]

export default function AdminLayout() {
  return <PortalLayout title="AeroMarine" role="Administrator" base="/admin" links={links} />
}