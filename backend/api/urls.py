from django.urls import path
from rest_framework.routers import DefaultRouter
from . import ops, portal, views 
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
urlpatterns += portal_router.urls
