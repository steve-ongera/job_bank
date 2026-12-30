// src/components/EmployerLayout.jsx
import PortalLayout from './PortalLayout'

const links = [
  ['', 'speedometer2', 'Dashboard'],
  { title: 'Hiring', items: [
    ['jobs', 'briefcase', 'My jobs'],
    ['applications', 'file-earmark-person', 'Applicants'],
  ] },
  { title: 'Organisation', items: [['company', 'building', 'Company profile']] },
]

export default function EmployerLayout() {
  return <PortalLayout title="AeroMarine" role="Employer" base="/employer" links={links} />
}