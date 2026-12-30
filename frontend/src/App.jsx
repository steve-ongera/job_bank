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
            <Route path="users" element={<AdminUsers />} />
            <Route path="audit" element={<AdminAuditLogs />} />
          </Route>

          {/* EMPLOYER */}
          <Route path="/employer" element={<ProtectedRoute role="employer"><EmployerLayout /></ProtectedRoute>}>
            <Route index element={<EmployerDashboard />} />
            <Route path="jobs" element={<EmployerJobs />} />
            <Route path="applications" element={<EmployerApplications />} />
            <Route path="company" element={<EmployerCompany />} />
          </Route>
        </Routes>
      </Suspense>
      <PrivacyChoices />
    </AuthProvider>
  )
}