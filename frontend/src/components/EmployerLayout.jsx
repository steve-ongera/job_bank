import PortalLayout from './PortalLayout'

const links = [
  ['', 'speedometer2', 'Dashboard'],
  { title: 'Hiring', items: [['jobs', 'briefcase', 'My jobs'], ['applications', 'file-earmark-person', 'Applicants'],
    ['shortlisted', 'star', 'Shortlisted'], ['interviews', 'calendar-event', 'Interviews'],
    ['offers', 'envelope-check', 'Job offers'], ['hired', 'person-check', 'Hired']] },
  { title: 'Insights', items: [['performance', 'bar-chart', 'Job performance'], ['archived', 'archive', 'Archived jobs']] },
  { title: 'Organisation', items: [['company', 'building', 'Company profile']] },
  { title: 'Company', items: [['team', 'people', 'Team members'], ['verification', 'patch-check', 'Verification'], ['analytics', 'graph-up', 'Hiring analytics'], ['billing', 'credit-card', 'Billing']] },
  { title: 'Account', items: [['inbox', 'chat-dots', 'Inbox'], ['notifications', 'bell', 'Notifications'], ['account', 'gear', 'Account settings']] },
]

export default function EmployerLayout() {
  return <PortalLayout title="AeroMarine" role="Employer" base="/employer" links={links} />
}
