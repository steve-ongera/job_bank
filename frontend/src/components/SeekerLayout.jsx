import PortalLayout from './PortalLayout'

const links = [
  ['', 'speedometer2', 'Dashboard'],
  ['profile', 'person', 'My profile'],
  { title: 'Job opportunities', items: [['jobs', 'search', 'Browse jobs'], ['recommended', 'stars', 'Recommended'], ['saved', 'bookmark', 'Saved jobs'], ['alerts', 'broadcast', 'Job alerts']] },
  { title: 'My applications', items: [['applications', 'list-check', 'Application tracking'], ['interviews', 'calendar-event', 'Interviews'], ['offers', 'envelope-check', 'Job offers']] },
  { title: 'Career development', items: [['training', 'mortarboard', 'Training and courses']] },
  { title: 'Account', items: [['inbox', 'chat-dots', 'Inbox'], ['notifications', 'bell', 'Notifications'], ['account', 'gear', 'Account settings']] },
]

export default function SeekerLayout() {
  return <PortalLayout title="AeroMarine" role="Job seeker" base="/seeker" links={links} />
}
