from django.conf import settings
from django.contrib import admin
from django.urls import path, include, re_path
from django.views.static import serve

urlpatterns = [path("django-admin/", admin.site.urls), path("api/", include("api.urls"))]

# development only: serves banner images and company logos, never the CVs
if settings.DEBUG:
    urlpatterns += [
        re_path(r"^media/sponsored/(?P<path>.*)$", serve,
                {"document_root": settings.MEDIA_ROOT / "sponsored"}),
        re_path(r"^media/company_logos/(?P<path>.*)$", serve,
                {"document_root": settings.MEDIA_ROOT / "company_logos"}),
        re_path(r"^media/occasions/(?P<path>.*)$", serve,
                {"document_root": settings.MEDIA_ROOT / "occasions"}),
    ]