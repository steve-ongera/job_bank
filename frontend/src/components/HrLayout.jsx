// src/components/HrLayout.jsx
import PortalLayout from './PortalLayout'

const links = [
  ['', 'speedometer2', 'Dashboard'],
  { title: 'Recruitment', items: [
    ['jobs', 'briefcase', 'My jobs'],
    ['applications', 'file-earmark-person', 'Applications'],
    ['shortlist', 'send-check', 'Shortlist'],
    ['interviews', 'calendar-event', 'Interviews'],
    ['offers', 'envelope-check', 'Job offers'],
    ['placements', 'person-check', 'Placements'],
  ] },
  { title: 'Candidates', items: [['candidates', 'people', 'Candidate database'], ['assessments', 'clipboard-check', 'Screening and assessments']] },
  { title: 'Productivity', items: [['tasks', 'check2-square', 'Tasks'], ['calendar', 'calendar3', 'Calendar']] },
  { title: 'Insights', items: [
    ['reports', 'bar-chart', 'Reports'],
  ] },
  { title: 'Account', items: [['inbox', 'chat-dots', 'Inbox'], ['notifications', 'bell', 'Notifications'], ['account', 'gear', 'Account settings']] },
]

export default function HrLayout() {
  return <PortalLayout title="AeroMarine" role="Recruiter" base="/hr" links={links} />
}
