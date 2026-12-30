"""Ad serving, plus the admin ads, users, security, audit and report endpoints."""
import csv
import random
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Count, F, Q, Sum
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import mixins, permissions, serializers, viewsets
from rest_framework.decorators import action, api_view, permission_classes, throttle_classes
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from . import audit, security
from .models import Application, Company, EmployerProfile, Job, Subscriber
from .models_ops import Ad, AdDailyStat, AuditLog, LoginGuard

User = get_user_model()


# ---------- public ad serving ----------
class AdViewThrottle(AnonRateThrottle):
    scope, rate = "ad_view", "600/hour"


class AdClickThrottle(AnonRateThrottle):
    scope, rate = "ad_click", "60/hour"


def live_ads():
    today = timezone.localdate()
    return Ad.objects.filter(Q(starts_on=None) | Q(starts_on__lte=today),
                             Q(ends_on=None) | Q(ends_on__gte=today), is_active=True)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def serve(request):
    """One weighted-random ad for each requested placement."""
    wanted = request.query_params.get("placements", "").split(",")
    groups = {}
    for ad in live_ads().filter(placement__in=wanted):
        groups.setdefault(ad.placement, []).append(ad)
    out = {}
    for placement, ads in groups.items():
        ad = random.choices(ads, weights=[max(a.weight, 1) for a in ads])[0]
        out[placement] = {"id": ad.id, "kind": ad.kind, "link_url": ad.link_url, "alt_text": ad.alt_text or ad.name,
                          "image": ad.image.url if ad.image else None, "adsense_slot": ad.adsense_slot}
    return Response(out)


def _count(pk, field):
    if live_ads().filter(pk=pk).exists():
        stat, _ = AdDailyStat.objects.get_or_create(ad_id=pk, day=timezone.localdate())
        AdDailyStat.objects.filter(pk=stat.pk).update(**{field: F(field) + 1})
    return Response(status=204)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([AdViewThrottle])
def impression(request, pk):
    return _count(pk, "impressions")


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([AdClickThrottle])
def click(request, pk):
    return _count(pk, "clicks")


# ---------- admin: ads ----------
class AdSerializer(serializers.ModelSerializer):
    impressions = serializers.IntegerField(read_only=True, default=0)
    clicks = serializers.IntegerField(read_only=True, default=0)
    # multipart forms treat a missing checkbox as False, so state the default
    is_active = serializers.BooleanField(default=True)

    class Meta:
        model, fields = Ad, "__all__"

    def validate(self, data):
        def value(key):
            return data.get(key, getattr(self.instance, key, None))
        if (value("kind") or Ad.Kind.IMAGE) == Ad.Kind.IMAGE:
            if not value("image") or not value("link_url"):
                raise serializers.ValidationError("A direct banner needs an image and a link.")
            if not value("link_url").startswith(("https://", "http://")):
                raise serializers.ValidationError("The link must start with http or https.")
        elif not str(value("adsense_slot") or "").isdigit():
            raise serializers.ValidationError("Enter the numeric AdSense slot ID.")
        if value("starts_on") and value("ends_on") and value("ends_on") < value("starts_on"):
            raise serializers.ValidationError("End date cannot be before start date.")
        return data


class Ads(viewsets.ModelViewSet):
    serializer_class, permission_classes = AdSerializer, [permissions.IsAdminUser]

    def get_queryset(self):
        return Ad.objects.annotate(impressions=Sum("stats__impressions", default=0),
                                   clicks=Sum("stats__clicks", default=0)).order_by("-created_at", "-id")


# ---------- admin: accounts ----------
class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    locked = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "email", "is_active", "last_login", "date_joined", "role", "locked"]

    def get_role(self, user):
        if user.is_superuser:
            return "superuser"
        if user.is_staff:
            return "admin"
        return "employer" if hasattr(user, "employer_profile") else "user"

    def get_locked(self, user):
        return security.is_locked(security.normalise(user.username))


class Users(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class, permission_classes = UserSerializer, [permissions.IsAdminUser]

    def get_queryset(self):
        qs = User.objects.select_related("employer_profile").order_by("-date_joined", "-id")
        q = self.request.query_params.get("q")
        return qs.filter(Q(username__icontains=q) | Q(email__icontains=q)) if q else qs

    def _target(self):
        user = self.get_object()
        if (user.is_staff or user.is_superuser) and not self.request.user.is_superuser:
            self.permission_denied(self.request, message="Only a superuser can manage admin accounts.")
        return user

    @action(detail=True, methods=["post"])
    def disable(self, request, pk=None):
        user = self._target()
        if user == request.user:
            return Response({"detail": "You cannot disable your own account."}, status=400)
        user.is_active = False
        user.save(update_fields=["is_active"])
        security.revoke(user)
        audit.log("account_disabled", request=request, target=user)
        return Response(UserSerializer(user).data)

    @action(detail=True, methods=["post"])
    def enable(self, request, pk=None):
        user = self._target()
        user.is_active = True
        user.save(update_fields=["is_active"])
        audit.log("account_enabled", request=request, target=user)
        return Response(UserSerializer(user).data)

    @action(detail=True, methods=["post"])
    def unlock(self, request, pk=None):
        user = self._target()
        security.clear_failures(security.normalise(user.username))
        audit.log("account_unlocked", request=request, target=user)
        return Response(UserSerializer(user).data)

    @action(detail=True, methods=["post"])
    def logout(self, request, pk=None):
        user = self._target()
        security.revoke(user)
        audit.log("sessions_revoked", request=request, target=user)
        return Response(UserSerializer(user).data)


# ---------- admin: audit log and security ----------
class AuditSerializer(serializers.ModelSerializer):
    class Meta:
        model, fields = AuditLog, "__all__"


class AuditPager(PageNumberPagination):
    page_size = 30


class AuditLogs(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Read only on purpose: there is no way to edit or delete entries through the API."""
    serializer_class, permission_classes, pagination_class = AuditSerializer, [permissions.IsAdminUser], AuditPager

    def get_queryset(self):
        qs, p = AuditLog.objects.all(), self.request.query_params
        if p.get("action"):
            qs = qs.filter(action=p["action"])
        if p.get("q"):
            qs = qs.filter(Q(actor_label__icontains=p["q"]) | Q(target_label__icontains=p["q"]) | Q(ip__icontains=p["q"]))
        for key, lookup in (("from", "created_at__date__gte"), ("to", "created_at__date__lte")):
            if _date(p.get(key)):
                qs = qs.filter(**{lookup: _date(p[key])})
        return qs


SECURITY_ACTIONS = ["login_failed", "code_failed", "account_locked", "account_disabled",
                    "account_enabled", "account_unlocked", "sessions_revoked", "login_blocked"]


@api_view(["GET"])
@permission_classes([permissions.IsAdminUser])
def security_overview(request):
    day = AuditLog.objects.filter(created_at__gte=timezone.now() - timedelta(hours=24))
    failed = day.filter(action__in=["login_failed", "code_failed"])
    return Response({
        "cards": {"Failed logins (24h)": failed.count(),
                  "Successful logins (24h)": day.filter(action="login").count(),
                  "Locked now": LoginGuard.objects.filter(locked_until__gt=timezone.now()).count(),
                  "Disabled accounts": User.objects.filter(is_active=False).count()},
        "locked": list(LoginGuard.objects.filter(locked_until__gt=timezone.now())
                       .values("identifier", "failures", "locked_until")),
        "top_ips": list(failed.exclude(ip=None).values("ip").annotate(total=Count("id")).order_by("-total")[:10]),
        "events": AuditSerializer(AuditLog.objects.filter(action__in=SECURITY_ACTIONS)[:50], many=True).data,
    })


@api_view(["POST"])
@permission_classes([permissions.IsAdminUser])
def unlock_identifier(request):
    identifier = security.normalise(request.data.get("identifier"))
    owner = User.objects.filter(username__iexact=identifier).first()
    if owner and owner.is_staff and not request.user.is_superuser:
        return Response({"detail": "Only a superuser can unlock admin accounts."}, status=403)
    security.clear_failures(identifier)
    audit.log("account_unlocked", request=request, label=identifier)
    return Response(status=204)


# ---------- admin: reports ----------
def _date(value):
    try:
        return parse_date(value or "")
    except ValueError:
        return None


def _range(request):
    end = _date(request.query_params.get("to")) or timezone.localdate()
    start = _date(request.query_params.get("from")) or end - timedelta(days=29)
    return start, end


def build_report(start, end):
    apps_ = Application.objects.filter(created_at__date__range=(start, end))
    jobs = Job.objects.filter(created_at__date__range=(start, end))
    stats = AdDailyStat.objects.filter(day__range=(start, end))
    ads = [{"ad": r["ad__name"], "advertiser": r["ad__advertiser"], "impressions": r["i"], "clicks": r["c"],
            "ctr_percent": round(100 * r["c"] / r["i"], 2) if r["i"] else 0, "price_kes": float(r["ad__price"])}
           for r in stats.values("ad", "ad__name", "ad__advertiser", "ad__price")
           .annotate(i=Sum("impressions"), c=Sum("clicks")).order_by("-i")]
    booked = Ad.objects.filter(created_at__date__range=(start, end)).aggregate(t=Sum("price", default=0))["t"]
    return {
        "summary": {"Jobs posted": jobs.count(), "Applications": apps_.count(),
                    "New companies": Company.objects.filter(created_at__date__range=(start, end)).count(),
                    "New employers": EmployerProfile.objects.filter(created_at__date__range=(start, end)).count(),
                    "New subscribers": Subscriber.objects.filter(created_at__date__range=(start, end)).count(),
                    "Ad bookings (KES)": float(booked)},
        "tables": {
            "applications_by_day": [{"date": str(r["d"]), "applications": r["n"]} for r in
                                    apps_.annotate(d=TruncDate("created_at")).values("d").annotate(n=Count("id")).order_by("d")],
            "applications_by_status": list(apps_.values("status").annotate(total=Count("id")).order_by("-total")),
            "jobs_by_sector": list(jobs.values("sector").annotate(total=Count("id")).order_by("-total")),
            "top_jobs": [{"job": r["job__title"], "company": r["job__company__name"], "applications": r["n"]} for r in
                         apps_.values("job", "job__title", "job__company__name").annotate(n=Count("id")).order_by("-n")[:10]],
            "ad_performance": ads,
        },
    }


def _safe_cell(value):
    text = str(value)
    # stop spreadsheet apps running user-supplied text as a formula
    return "'" + text if text.startswith(("=", "+", "-", "@", "\t", "\r")) else text


@api_view(["GET"])
@permission_classes([permissions.IsAdminUser])
def reports(request):
    start, end = _range(request)
    data = build_report(start, end)
    name = request.query_params.get("export")
    if name not in data["tables"]:
        return Response({"from": start, "to": end, **data})
    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = f'attachment; filename="{name}_{start}_{end}.csv"'
    rows = data["tables"][name]
    if rows:
        writer = csv.writer(response)
        writer.writerow(rows[0])
        writer.writerows([_safe_cell(v) for v in row.values()] for row in rows)
    audit.log("report_exported", request=request, label=name)
    return response
