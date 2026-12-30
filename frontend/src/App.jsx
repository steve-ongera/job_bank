// src/App.jsx
import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import SiteLayout from './components/SiteLayout'
import AdminLayout from './components/AdminLayout'
import EmployerLayout from './components/EmployerLayout'
import PageLoader from './components/PageLoader'
import PrivacyChoices from './components/PrivacyChoices'

// Pages are lazy-loaded; the layouts and loader stay eager.
// website
const Home = lazy(() => import('./pages/website/Home'))
const JobDetail = lazy(() => import('./pages/website/JobDetail'))
const Apply = lazy(() => import('./pages/website/Apply'))
const Companies = lazy(() => import('./pages/website/Companies'))
const CompanyDetail = lazy(() => import('./pages/website/CompanyDetail'))
const CareerAdvice = lazy(() => import('./pages/website/CareerAdvice'))
const ArticleDetail = lazy(() => import('./pages/website/ArticleDetail'))
const About = lazy(() => import('./pages/website/About'))
const Contact = lazy(() => import('./pages/website/Contact'))
const NotFound = lazy(() => import('./pages/website/NotFound'))

// auth
const Login = lazy(() => import('./pages/auth/Login'))
const RegisterEmployer = lazy(() => import('./pages/auth/RegisterEmployer'))

// admin
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminJobs = lazy(() => import('./pages/admin/Jobs'))
const AdminCompanies = lazy(() => import('./pages/admin/Companies'))
const AdminEmployers = lazy(() => import('./pages/admin/Employers'))
const AdminApplications = lazy(() => import('./pages/admin/Applications'))
const AdminArticles = lazy(() => import('./pages/admin/Articles'))
const AdminMessages = lazy(() => import('./pages/admin/Messages'))
const AdminSubscribers = lazy(() => import('./pages/admin/Subscribers'))
const AdminOccasions = lazy(() => import('./pages/admin/Occasions'))
const AdminAds = lazy(() => import('./pages/admin/Ads'))
const AdminReports = lazy(() => import('./pages/admin/Reports'))
const AdminSecurity = lazy(() => import('./pages/admin/Security'))
const AdminUsers = lazy(() => import('./pages/admin/Users'))
const AdminAuditLogs = lazy(() => import('./pages/admin/AuditLogs'))

// recruiter
const HrLayout = lazy(() => import('./components/HrLayout'))
const AdminRecruiters = lazy(() => import('./pages/admin/Recruiters'))

const HrDashboard = lazy(() => import('./pages/hr/Dashboard'))
const HrJobs = lazy(() => import('./pages/hr/Jobs'))
const HrInterviews = lazy(() => import('./pages/hr/Interviews'))
const HrReports = lazy(() => import('./pages/hr/Reports'))

// job seeker
const SeekerLayout = lazy(() => import('./components/SeekerLayout'))
const RegisterSeeker = lazy(() => import('./pages/auth/RegisterSeeker'))
const SeekerOverview = lazy(() => import('./pages/seeker/Overview'))
const SeekerJobs = lazy(() => import('./pages/seeker/Jobs'))
const SeekerProfile = lazy(() => import('./pages/seeker/Profile'))
const SeekerBackground = lazy(() => import('./pages/seeker/Background'))

const Pipeline = lazy(() => import('./pages/hiring/Pipeline'))

const Settings = lazy(() => import('./pages/account/Settings'))
const Notifications = lazy(() => import('./pages/account/Notifications'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))

const Inbox = lazy(() => import('./pages/inbox/Messages'))
const SeekerAlerts = lazy(() => import('./pages/seeker/Alerts'))
const EmailTemplates = lazy(() => import('./pages/admin/EmailTemplates'))

const HrCandidates = lazy(() => import('./pages/hr/Candidates'))
const HrAssessments = lazy(() => import('./pages/hr/Assessments'))
const HrTasks = lazy(() => import('./pages/hr/Tasks'))
const HrCalendar = lazy(() => import('./pages/hr/Calendar'))

const JobSeekers = lazy(() => import('./pages/admin/JobSeekers'))
const Lookups = lazy(() => import('./pages/admin/Lookups'))
const PlatformSettings = lazy(() => import('./pages/admin/PlatformSettings'))

const EmployerInsights = lazy(() => import('./pages/employer/Insights'))

const XSkills = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.Skills })))
const XReferences = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.References })))
const XCourses = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.Courses })))
const XPlans = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.Plans })))
const XPayments = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.Payments })))
const XVerification = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.Verification })))
const XTeam = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.Team })))
const XAnalytics = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.Analytics })))
const XRoles = lazy(() => import('./pages/extras/Pages').then(m => ({ default: m.Roles })))

// employer
const EmployerDashboard = lazy(() => import('./pages/employer/Dashboard'))
const EmployerJobs = lazy(() => import('./pages/employer/Jobs'))
const EmployerApplications = lazy(() => import('./pages/employer/Applications'))
const EmployerCompany = lazy(() => import('./pages/employer/CompanyProfile'))

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader full />}>
        <Routes>
          {/* WEBSITE */}
          <Route element={<SiteLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/jobs/:slug" element={<JobDetail />} />
            <Route path="/jobs/:slug/apply" element={<Apply />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/companies/:slug" element={<CompanyDetail />} />
            <Route path="/career-advice" element={<CareerAdvice />} />
            <Route path="/career-advice/:slug" element={<ArticleDetail />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/register/employer" element={<RegisterEmployer />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* ADMIN */}
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/register" element={<RegisterSeeker />} />
          <Route path="/seeker" element={<ProtectedRoute role="seeker"><SeekerLayout /></ProtectedRoute>}>
            <Route index element={<SeekerOverview />} />
            <Route path="jobs/:slug?" element={<SeekerJobs key="all" />} />
            <Route path="recommended/:slug?" element={<SeekerJobs key="rec" mode="recommended" />} />
            <Route path="saved/:slug?" element={<SeekerJobs key="saved" mode="saved" />} />
            <Route path="applications" element={<SeekerOverview key="apps" view="applications" />} />
            <Route path="interviews" element={<SeekerOverview key="int" view="interviews" />} />
            <Route path="offers" element={<Pipeline key="offers" view="offers" />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="account" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="alerts" element={<SeekerAlerts />} />
            <Route path="skills" element={<XSkills />} />
            <Route path="references" element={<XReferences />} />
            <Route path="training" element={<XCourses />} />
            <Route path="profile" element={<SeekerProfile />} />
            <Route path="background" element={<SeekerBackground />} />
          </Route>
          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="employers" element={<AdminEmployers />} />
            <Route path="jobs" element={<AdminJobs />} />
            <Route path="companies" element={<AdminCompanies />} />
            <Route path="articles" element={<AdminArticles />} />
            <Route path="applications" element={<AdminApplications />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="subscribers" element={<AdminSubscribers />} />
            <Route path="occasions" element={<AdminOccasions />} />
            <Route path="ads" element={<AdminAds />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="security" element={<AdminSecurity />} />
            <Route path="shortlists" element={<Pipeline key="shortlisted" view="shortlisted" />} />
            <Route path="interviews" element={<Pipeline key="interviews" view="interviews" />} />
            <Route path="placements" element={<Pipeline key="placements" view="placements" />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="account" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="email-templates" element={<EmailTemplates />} />
            <Route path="seekers" element={<JobSeekers />} />
            <Route path="settings" element={<PlatformSettings />} />
            <Route path="categories" element={<Lookups key="category" kind="category" />} />
            <Route path="specialisations" element={<Lookups key="specialisation" kind="specialisation" />} />
            <Route path="locations" element={<Lookups key="location" kind="location" />} />
            <Route path="verification" element={<XVerification />} />
            <Route path="plans" element={<XPlans />} />
            <Route path="payments" element={<XPayments />} />
            <Route path="training" element={<XCourses />} />
            <Route path="roles" element={<XRoles />} />
            <Route path="recruiters" element={<AdminRecruiters />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="audit" element={<AdminAuditLogs />} />
          </Route>

          {/* HR RECRUITER */}
          <Route path="/hr" element={<ProtectedRoute role="hr"><HrLayout /></ProtectedRoute>}>
            <Route index element={<HrDashboard />} />
            <Route path="jobs" element={<HrJobs />} />
            <Route path="applications" element={<AdminApplications hr />} />
            <Route path="shortlist" element={<AdminApplications key="shortlist" hr sent />} />
            <Route path="interviews" element={<HrInterviews />} />
            <Route path="offers" element={<Pipeline key="offers" view="offers" />} />
            <Route path="placements" element={<Pipeline key="placements" view="placements" />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="account" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="candidates" element={<HrCandidates />} />
            <Route path="assessments" element={<HrAssessments />} />
            <Route path="tasks" element={<HrTasks />} />
            <Route path="calendar" element={<HrCalendar />} />
            <Route path="reports" element={<HrReports />} />
          </Route>

          {/* EMPLOYER */}
          <Route path="/employer" element={<ProtectedRoute role="employer"><EmployerLayout /></ProtectedRoute>}>
            <Route index element={<EmployerDashboard />} />
            <Route path="jobs" element={<EmployerJobs />} />
            <Route path="applications" element={<EmployerApplications />} />
            <Route path="shortlisted" element={<Pipeline key="shortlisted" view="shortlisted" />} />
            <Route path="interviews" element={<Pipeline key="interviews" view="interviews" />} />
            <Route path="offers" element={<Pipeline key="offers" view="offers" />} />
            <Route path="hired" element={<Pipeline key="placements" view="placements" />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="account" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="performance" element={<EmployerInsights key="perf" />} />
            <Route path="archived" element={<EmployerInsights key="arch" archived />} />
            <Route path="team" element={<XTeam />} />
            <Route path="verification" element={<XVerification />} />
            <Route path="analytics" element={<XAnalytics />} />
            <Route path="billing" element={<XPayments />} />
            <Route path="company" element={<EmployerCompany />} />
          </Route>
        </Routes>
      </Suspense>
      <PrivacyChoices />
    </AuthProvider>
  )
}
