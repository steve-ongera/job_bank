from datetime import timedelta
from django.db.models import Max, Q
from django.http import FileResponse
from django.utils import timezone
from rest_framework import viewsets, permissions
from rest_framework.decorators import action, api_view, permission_classes, throttle_classes
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from . import audit
from .models import Company, Job, Article, Application, ApplicationStatusLog, Subscriber, ContactMessage
from .serializers import (CompanySerializer, JobSerializer, ArticleSerializer,
                          ApplicationSerializer, SubscriberSerializer, MessageSerializer)

class StaffWrite(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.method in permissions.SAFE_METHODS or request.user.is_staff

class Base(viewsets.ModelViewSet):
    lookup_field = "slug"
    permission_classes = [StaffWrite]

class Companies(Base):
    serializer_class = CompanySerializer

    def get_queryset(self):
        qs = Company.objects.all()
        # hide companies whose employer account has not been approved
        if self.request.user.is_staff:
            return qs
        return qs.exclude(recruiters__is_approved=False).exclude(recruiters__user__is_active=False)

    @action(detail=True)
    def openings(self, request, slug=None):
        company = self.get_object()
        jobs = company.jobs.select_related("company")
        if not request.user.is_staff:
            jobs = jobs.filter(is_active=True)
        return Response({"company": CompanySerializer(company).data, "jobs": JobSerializer(jobs, many=True).data})

class Articles(Base):
    queryset, serializer_class = Article.objects.all(), ArticleSerializer

class Jobs(Base):
    serializer_class = JobSerializer

    def get_queryset(self):
        qs, p = Job.objects.select_related("company"), self.request.query_params
        if not self.request.user.is_staff:
            # also hide jobs belonging to disabled employer accounts
            qs = qs.filter(is_active=True).exclude(company__recruiters__user__is_active=False)
        if p.get("company"):
            qs = qs.filter(company__slug=p["company"])
        for key in ("sector", "field", "job_type"):
            if p.get(key):
                qs = qs.filter(**{f"{key}__iexact": p[key]})
        if p.get("location"):
            qs = qs.filter(location__icontains=p["location"])
        if p.get("q"):
            qs = qs.filter(Q(title__icontains=p["q"]) | Q(company__name__icontains=p["q"]))
        if p.get("featured"):
            qs = qs.filter(featured=True)
        if p.get("days", "").isdigit():
            qs = qs.filter(created_at__gte=timezone.now() - timedelta(days=min(int(p["days"]), 3650)))
        return qs

class LoginThrottle(AnonRateThrottle):
    scope, rate = "login", "10/min"

@api_view(["GET"])
@permission_classes([permissions.IsAdminUser])
def stats(request):
    return Response({"Jobs": Job.objects.count(), "Live jobs": Job.objects.filter(is_active=True).count(),
                     "Companies": Company.objects.count(), "Applications": Application.objects.count(),
                     "Unhandled messages": ContactMessage.objects.filter(is_handled=False).count(),
                     "Subscribers": Subscriber.objects.count(), "Articles": Article.objects.count()})


class PublicPostThrottle(AnonRateThrottle):
    scope, rate = "public_post", "20/hour"


class PublicCreate(viewsets.ModelViewSet):
    """Anyone may submit; only staff may read, change or delete."""
    def get_permissions(self):
        return [permissions.AllowAny() if self.action == "create" else permissions.IsAdminUser()]

    def get_throttles(self):
        return [PublicPostThrottle()] if self.action == "create" else []


class Applications(PublicCreate):
    queryset = Application.objects.select_related("job__company")
    serializer_class = ApplicationSerializer

    def perform_update(self, serializer):
        old = serializer.instance.status
        item = serializer.save()
        if item.status != old:
            ApplicationStatusLog.objects.create(application=item, status=item.status, changed_by=self.request.user)

    @action(detail=True)
    def cv(self, request, pk=None):
        application = self.get_object()
        audit.log("cv_downloaded", request=request, target=application)
        return FileResponse(application.cv.open("rb"), as_attachment=True)


class Subscribers(PublicCreate):
    queryset, serializer_class = Subscriber.objects.all(), SubscriberSerializer


class Messages(PublicCreate):
    queryset, serializer_class = ContactMessage.objects.all(), MessageSerializer

    def perform_create(self, serializer):
        serializer.save(is_handled=False)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def listings(request):
    """Latest openings grouped by company, using the same filters as /jobs/."""
    view = Jobs()
    view.request = request
    jobs = view.get_queryset()
    groups = jobs.values("company").annotate(latest=Max("created_at")).order_by("-latest", "company")
    pager = PageNumberPagination()
    page = pager.paginate_queryset(groups, request)
    found = {}
    for job in jobs.filter(company__in=[g["company"] for g in page]):
        found.setdefault(job.company_id, []).append(job)
    return pager.get_paginated_response([{
        "company": CompanySerializer(found[g["company"]][0].company).data, "latest": g["latest"],
        "jobs": [{"id": j.id, "title": j.title, "slug": j.slug} for j in found[g["company"]]],
    } for g in page])


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def suggest(request):
    """Job title, company and location suggestions, from publicly visible jobs only."""
    term = request.query_params.get("q", "").strip()[:60]
    if len(term) < 2:
        return Response([])
    jobs = Job.objects.filter(is_active=True).exclude(company__recruiters__user__is_active=False)

    def matches(field):
        return list(jobs.filter(**{f"{field}__icontains": term})
                    .order_by(field).values_list(field, flat=True).distinct()[:8])

    if request.query_params.get("type") == "location":
        return Response(matches("location"))
    return Response(list(dict.fromkeys(matches("title") + matches("company__name")))[:8])