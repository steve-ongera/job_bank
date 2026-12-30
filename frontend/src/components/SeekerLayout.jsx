import PortalLayout from './PortalLayout'

const links = [
  ['', 'speedometer2', 'Dashboard'],
  { title: 'Job opportunities', items: [['jobs', 'search', 'Browse jobs'], ['recommended', 'stars', 'Recommended'], ['saved', 'bookmark', 'Saved jobs'], ['alerts', 'broadcast', 'Job alerts']] },
  { title: 'My applications', items: [['applications', 'list-check', 'Application tracking'], ['interviews', 'calendar-event', 'Interviews'], ['offers', 'envelope-check', 'Job offers']] },
  { title: 'Career profile', items: [['profile', 'person', 'My profile and CV'], ['background', 'mortarboard', 'Education and experience']] },
  { title: 'Career development', items: [['skills', 'tools', 'Skills'], ['references', 'person-check', 'References'], ['training', 'mortarboard', 'Training and courses']] },
  { title: 'Account', items: [['inbox', 'chat-dots', 'Inbox'], ['notifications', 'bell', 'Notifications'], ['account', 'gear', 'Account settings']] },
]

export default function SeekerLayout() {
  return <PortalLayout title="AeroMarine" role="Job seeker" base="/seeker" links={links} />
}
