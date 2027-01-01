from django.urls import path
from rest_framework.routers import DefaultRouter
from . import ops, portal, views 
from .recruiting import Assignments, HrApplications, Recruiters
from .hr_portal import HrInterviews, HrJobs, hr_reports
from . import seeker
from . import hiring
from . import account
from . import inbox
from . import tools
from . import setup
from . import apply
from . import extras, roles
from . import profile_extra
from . import questions
from .occasions import Occasions, current_occasion
from api.sitemap import sitemap_xml

router = DefaultRouter()
router.register("jobs", views.Jobs, basename="job")
router.register("companies", views.Companies, basename="company")
router.register("articles", views.Articles)
router.register("admin/occasions", Occasions)

for name, view in [("applications", views.Applications), ("subscribers", views.Subscribers), ("messages", views.Messages)]:
    router.register(name, view)

urlpatterns = [
    path("auth/login/", portal.login),
    path("suggest/", views.suggest),
    path("auth/verify/", portal.verify_code),
    path("auth/resend/", portal.resend_code),
    path("auth/logout/", portal.logout),
    path("auth/register/employer/", portal.register_employer),
    path("employer/company/", portal.my_company),
    path("employer/stats/", portal.my_stats),
    path("admin/stats/", views.stats),
    path("admin/reports/", ops.reports),
    path("admin/security/", ops.security_overview),
    path("admin/security/unlock/", ops.unlock_identifier),
    path("hr/reports/", hr_reports),
    path("auth/register/seeker/", seeker.register_seeker),
    path("seeker/profile/", seeker.profile),
    path("seeker/overview/", seeker.overview),
    path("hiring/pipeline/", hiring.pipeline),
    path("hiring/offers/", hiring.make_offer),
    path("hiring/offers/<int:pk>/respond/", hiring.respond),
    path("hiring/interviews/", hiring.schedule),
    path("account/", account.account),
    path("account/password/", account.change_password),
    path("account/close/", account.close_account),
    path("account/notifications/", account.notifications),
    path("auth/forgot/", account.forgot_password),
    path("auth/reset/", account.reset_password),
    path("inbox/", inbox.inbox),
    path("hr/candidates/", tools.candidates),
    path("hr/calendar/", tools.calendar),
    path("admin/settings/", setup.platform_settings),
    path("seeker/cv/", apply.upload_cv),
    path("seeker/documents/", apply.documents),
    path("seeker/documents/<int:pk>/", apply.remove_document),
    path("seeker/matches/", apply.matches),
    path("documents/<int:application>/", apply.application_documents),
    path("documents/<int:application>/<int:pk>/", apply.application_document),
    path("employer/team/", extras.team),
    path("employer/team/<int:pk>/", extras.remove_member),
    path("admin/roles/", roles.staff_roles),
    path("seeker/extra/", profile_extra.extra),
    path("seeker/<int:pk>/cv/", profile_extra.my_cv),
    path("job-questions/<slug:slug>/", questions.questions),
    path("job-answers/<slug:slug>/", questions.job_answers),
    path("cv-read/", questions.read_cv),
    path("job-apply/<slug:slug>/", questions.apply_to_job),
    path("listings/", views.listings),
    path("occasion/", current_occasion),
    # "sponsored", not "ads": ad blockers block URLs containing "ads"
    path("sponsored/", ops.serve),
    path("sponsored/<int:pk>/view/", ops.impression),
    path("sponsored/<int:pk>/click/", ops.click),
    path("sitemap.xml", sitemap_xml),

] + router.urls

portal_router = DefaultRouter()
portal_router.include_root_view = False
portal_router.register("employer/jobs", portal.MyJobs, basename="my-job")
portal_router.register("employer/applications", portal.MyApplications, basename="my-application")
portal_router.register("admin/employers", portal.Employers)
portal_router.register("admin/ads", ops.Ads, basename="ad")
portal_router.register("admin/users", ops.Users, basename="user")
portal_router.register("admin/audit", ops.AuditLogs, basename="audit")
portal_router.register("hr/applications", HrApplications, basename="hr-application")
portal_router.register("admin/recruiters", Recruiters)
portal_router.register("admin/assignments", Assignments)
portal_router.register("hr/jobs", HrJobs, basename="hr-job")
portal_router.register("hr/interviews", HrInterviews, basename="hr-interview")
for name, view in [("saved", seeker.Saved), ("education", seeker.Educations), ("experience", seeker.Experiences), ("licences", seeker.Licences)]:
    portal_router.register(f"seeker/{name}", view, basename=f"seeker-{name}")
portal_router.register("seeker/alerts", inbox.Alerts, basename="alert")
portal_router.register("admin/email-templates", inbox.Templates)
portal_router.register("hr/assessments", tools.Assessments, basename="assessment")
portal_router.register("hr/tasks", tools.Tasks, basename="task")
portal_router.register("admin/seekers", setup.Seekers, basename="seeker-account")
portal_router.register("admin/lookups", setup.Lookups)
portal_router.register("seeker/skills", extras.Skills, basename="skill")
portal_router.register("seeker/references", extras.References, basename="reference")
portal_router.register("courses", extras.Courses, basename="course")
portal_router.register("billing/plans", extras.Plans, basename="plan")
portal_router.register("billing/payments", extras.Payments, basename="payment")
portal_router.register("company-documents", extras.CompanyDocuments, basename="company-document")
urlpatterns += portal_router.urls
