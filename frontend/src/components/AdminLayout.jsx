import PortalLayout from './PortalLayout'

const links = [
  ['', 'speedometer2', 'Dashboard'],
  ['reports', 'bar-chart', 'Reports'],
  ['messages', 'chat-square-text', 'Messages'],
  { title: 'Recruitment', items: [['jobs', 'briefcase', 'Jobs'], ['applications', 'file-earmark-person', 'Applications'],
    ['shortlists', 'star', 'Shortlists'], ['interviews', 'calendar-event', 'Interviews'], ['placements', 'person-check', 'Placements'],
    ['companies', 'building', 'Companies'], ['employers', 'people', 'Employers'], ['recruiters', 'person-badge', 'Recruiters'], ['seekers', 'person-lines-fill', 'Job seekers']] },
  { title: 'Content', items: [['articles', 'newspaper', 'Articles'], ['subscribers', 'bell', 'Subscribers'], ['occasions', 'stars', 'Occasions'], ['email-templates', 'envelope-paper', 'Email templates']] },
  { title: 'Revenue', items: [['ads', 'megaphone', 'Ads']] },
  { title: 'Security', items: [['security', 'shield-lock', 'Monitoring'], ['users', 'person-gear', 'Accounts'], ['audit', 'journal-text', 'Audit logs']] },
  { title: 'System', items: [['settings', 'sliders', 'Platform settings'], ['categories', 'tags', 'Job categories'],
    ['specialisations', 'diagram-3', 'Specialisations'], ['locations', 'geo-alt', 'Locations']] },
  { title: 'Billing and access', items: [['verification', 'patch-check', 'Verification'], ['plans', 'box', 'Plans'], ['payments', 'credit-card', 'Payments'], ['training', 'mortarboard', 'Courses'], ['roles', 'key', 'Roles']] },
  { title: 'Account', items: [['inbox', 'chat-dots', 'Inbox'], ['notifications', 'bell', 'Notifications'], ['account', 'gear', 'Account settings']] },
]

export default function AdminLayout() {
  return <PortalLayout title="AeroMarine" role="Administrator" base="/admin" links={links} />
}
