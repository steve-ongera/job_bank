"""Login (password, then emailed code), employer registration and the employer portal. Every employer query is scoped to their company."""
import uuid

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.signals import user_logged_in
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework.exceptions import PermissionDenied
from django.utils import timezone
from django.db.models import Q
from rest_framework import mixins, permissions, serializers, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response
from . import audit, security
from .models import Application, Company, EmployerProfile, Job
from .models_ops import LoginChallenge
from .models_setup import PlatformSetting
from .models_hr import role_of
from .serializers import ApplicationSerializer, CompanySerializer, JobSerializer
from .views import Applications, LoginThrottle

User = get_user_model()


class IsEmployer(permissions.BasePermission):
    def has_permission(self, request, view):
        profile = getattr(request.user, "employer_profile", None)
        return bool(profile and profile.is_approved)


def _wrong():
    return Response({"detail": "Wrong username or password."}, status=400)


def _locked():
    return Response({"detail": f"Too many failed attempts. Try again in {security.lock_minutes()} minutes "
                               "or contact support."}, status=429)


def _mail_failed():
    return Response({"detail": "We could not send your code. Please try again shortly."}, status=503)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([LoginThrottle])
def login(request):
    """Step 1: check the password, then email a 6-digit code. No token is issued here."""
    username = str(request.data.get("username", "")).strip()
    identifier = security.normalise(username)
    password = request.data.get("password")
    if security.is_locked(identifier):
        audit.log("login_blocked", request=request, label=identifier)
        return _locked()
    user = authenticate(username=identifier, password=password) or authenticate(username=username, password=password)
    if not user or not role_of(user):
        return _locked() if security.record_failure(identifier, request, "login_failed") else _wrong()
    if role_of(user) == "pending":
        return Response({"detail": "Your account is waiting for approval."}, status=403)
    if not user.email:
        return Response({"detail": "This account has no email address. Ask an administrator to add one."}, status=400)
    try:
        challenge = security.start_challenge(user, identifier)
    except OSError:                       # SMTP errors are OSError subclasses
        return _mail_failed()
    return Response({"otp_required": True, "challenge": str(challenge.id)})


def _challenge(request):
    try:
        key = uuid.UUID(str(request.data.get("challenge")))
    except ValueError:
        return None
    return LoginChallenge.objects.select_related("user").filter(
        id=key, used=False, expires_at__gt=timezone.now(), user__is_active=True).first()


def _expired():
    return Response({"detail": "This code has expired. Please log in again.", "restart": True}, status=400)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([LoginThrottle])
def verify_code(request):
    """Step 2: check the code and issue the token."""
    challenge = _challenge(request)
    if not challenge:
        return _expired()
    if security.is_locked(challenge.identifier):
        return _locked()
    if not security.code_matches(challenge, request.data.get("code")):
        if security.record_failure(challenge.identifier, request, "code_failed"):
            return _locked()
        return Response({"detail": "Wrong code."}, status=400)
    # claim the code atomically so it cannot be used twice
    if not LoginChallenge.objects.filter(id=challenge.id, used=False).update(used=True):
        return _expired()
    user = challenge.user
    security.clear_failures(challenge.identifier)
    Token.objects.filter(user=user).delete()      # new session, old one ends
    token = Token.objects.create(user=user)
    user_logged_in.send(sender=type(user), request=request._request, user=user)
    audit.log("login", request=request, actor=user, target=user)
    return Response({"token": token.key, "role": role_of(user)})


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([LoginThrottle])
def resend_code(request):
    challenge = _challenge(request)
    if not challenge:
        return _expired()
    try:
        error = security.resend(challenge)
    except OSError:
        return _mail_failed()
    return Response({"detail": error or "A new code has been sent."}, status=429 if error else 200)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def logout(request):
    audit.log("logout", request=request)
    Token.objects.filter(user=request.user).delete()
    return Response(status=204)


class RegisterSerializer(serializers.Serializer):
    company_name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=150)
    phone = serializers.CharField(max_length=30)
    password = serializers.CharField(write_only=True)

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_password(self, value):
        validate_password(value)
        return value


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([LoginThrottle])
def register_employer(request):
    if not PlatformSetting.current().allow_employer_signup:
        return Response({"detail": "Registration is closed at the moment."}, status=403)
    form = RegisterSerializer(data=request.data)
    form.is_valid(raise_exception=True)
    d = form.validated_data
    with transaction.atomic():
        user = User.objects.create_user(d["email"], d["email"], d["password"])
        company = Company.objects.create(name=d["company_name"], email=d["email"], phone=d["phone"])
        EmployerProfile.objects.create(user=user, company=company, phone=d["phone"])
    return Response({"detail": "Registered. Waiting for approval."}, status=201)


class OwnJobSerializer(JobSerializer):
    class Meta(JobSerializer.Meta):
        read_only_fields = ["slug", "company", "featured", "views"]


class OwnCompanySerializer(CompanySerializer):
    class Meta(CompanySerializer.Meta):
        read_only_fields = ["slug", "is_verified"]


class OwnApplicationSerializer(ApplicationSerializer):
    class Meta(ApplicationSerializer.Meta):
        exclude = ["applicant", "admin_notes", "cv"]
        extra_kwargs = {}
        read_only_fields = ["job", "full_name", "email", "phone", "experience_years", "cover_letter"]

    def validate(self, data):
        return data  # only status is writable here


def profile_percent(company):
    weights = {"name": 10, "about": 20, "email": 15, "phone": 15, "city": 15, "address": 15, "logo": 5, "website": 5}
    return sum(weight for field, weight in weights.items() if getattr(company, field))


class MyJobs(viewsets.ModelViewSet):
    serializer_class, permission_classes, lookup_field = OwnJobSerializer, [IsEmployer], "slug"

    def get_queryset(self):
        return Job.objects.filter(company=self.request.user.employer_profile.company)

    def perform_create(self, serializer):
        company = self.request.user.employer_profile.company
        if profile_percent(company) < 90:
            raise PermissionDenied("Complete at least 90% of your company profile before posting a job.")
        serializer.save(company=company)


class MyApplications(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    serializer_class, permission_classes = OwnApplicationSerializer, [IsEmployer]
    perform_update = Applications.perform_update
    cv = Applications.cv

    def get_queryset(self):
        return Application.objects.filter(job__company=self.request.user.employer_profile.company).filter(
            Q(job__assignment__isnull=True) | Q(shortlist__isnull=False)).select_related("job__company")


@api_view(["GET", "PATCH"])
@permission_classes([IsEmployer])
def my_company(request):
    company = request.user.employer_profile.company
    if request.method == "PATCH":
        form = OwnCompanySerializer(company, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        form.save()
    return Response(OwnCompanySerializer(company).data)


@api_view(["GET"])
@permission_classes([IsEmployer])
def my_stats(request):
    company = request.user.employer_profile.company
    applications = Application.objects.filter(job__company=company)
    return Response({"Jobs": company.jobs.count(), "Live jobs": company.jobs.filter(is_active=True).count(),
                     "Applications": applications.count(), "Shortlisted": applications.filter(status="shortlisted").count()})


class EmployerSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model, fields = EmployerProfile, ["id", "company_name", "email", "phone", "is_approved"]
        read_only_fields = ["phone"]


class Employers(mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    queryset = EmployerProfile.objects.select_related("user", "company")
    serializer_class, permission_classes = EmployerSerializer, [permissions.IsAdminUser]
