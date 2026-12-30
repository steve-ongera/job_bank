from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import mixins, permissions, serializers, viewsets
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response

from .models import Application, Education, Experience, Interview, Licence, SavedJob, SeekerLicence, SeekerProfile
from .models_setup import PlatformSetting
from .models_profile import ProfileExtra
from .views import LoginThrottle

User = get_user_model()


class IsSeeker(permissions.BasePermission):
    def has_permission(self, request, view):
        return hasattr(request.user, "seeker_profile")


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=140)
    email = serializers.EmailField(max_length=150)
    password = serializers.CharField(write_only=True)

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(Q(username__iexact=value) | Q(email__iexact=value)).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_password(self, value):
        validate_password(value)
        return value


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([LoginThrottle])
def register_seeker(request):
    if not PlatformSetting.current().allow_seeker_signup:
        return Response({"detail": "Registration is closed at the moment."}, status=403)
    form = RegisterSerializer(data=request.data)
    form.is_valid(raise_exception=True)
    d = form.validated_data
    first, _, last = d["full_name"].partition(" ")
    with transaction.atomic():
        user = User.objects.create_user(d["email"], d["email"], d["password"], first_name=first[:150], last_name=last[:150])
        d2 = request.data
        level, years = str(d2.get("education_level", "")), str(d2.get("experience_years", ""))
        profile = SeekerProfile.objects.create(
            user=user, education_level=level if level in ("certificate", "diploma", "degree", "masters") else "",
            experience_years=min(int(years), 60) if years.isdigit() else 0)
        ProfileExtra.objects.create(profile=profile, job_field=str(d2.get("job_field", ""))[:80],
                                    job_location=str(d2.get("job_location", ""))[:80])
    return Response({"detail": "Account created. You can now sign in."}, status=201)


def my_applications(user):
    # email match is safe: a token is only issued after the emailed login code
    return Application.objects.filter(Q(applicant=user) | Q(email__iexact=user.email)).select_related("job__company")


class ProfileSerializer(serializers.ModelSerializer):
    has_cv = serializers.SerializerMethodField()

    class Meta:
        model = SeekerProfile
        exclude = ["user"]
        extra_kwargs = {"cv": {"write_only": True}}

    def get_has_cv(self, profile):
        return bool(profile.cv)


@api_view(["GET", "PATCH"])
@permission_classes([IsSeeker])
def profile(request):
    item = request.user.seeker_profile
    if request.method == "PATCH":
        form = ProfileSerializer(item, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        form.save()
    return Response(ProfileSerializer(item).data)


@api_view(["GET"])
@permission_classes([IsSeeker])
def overview(request):
    mine = my_applications(request.user)
    interviews = Interview.objects.filter(application__in=mine, scheduled_at__gte=timezone.now()).order_by("scheduled_at")
    return Response({
        "totals": {"Applications": mine.count(), "Shortlisted": mine.filter(status="shortlisted").count(),
                   "Saved jobs": request.user.saved_jobs.count(), "Upcoming interviews": interviews.count()},
        "applications": [{"id": a.id, "job": str(a.job), "status": a.get_status_display(),
                          "applied": a.created_at} for a in mine],
        "interviews": [{"id": i.id, "job": str(i.application.job), "when": i.scheduled_at,
                        "mode": i.get_mode_display(), "where": i.venue_or_link} for i in interviews],
        "licence_types": list(Licence.objects.values("id", "name")),
    })


class SavedSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="job.__str__", read_only=True)
    slug = serializers.CharField(source="job.slug", read_only=True)

    class Meta:
        model, fields = SavedJob, ["id", "job", "title", "slug"]


class Saved(mixins.ListModelMixin, mixins.CreateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    serializer_class, permission_classes = SavedSerializer, [IsSeeker]

    def get_queryset(self):
        return SavedJob.objects.filter(user=self.request.user).select_related("job__company")

    def perform_create(self, serializer):
        serializer.instance = SavedJob.objects.get_or_create(user=self.request.user, job=serializer.validated_data["job"])[0]


class Owned(viewsets.ModelViewSet):
    """Records that belong to the signed-in seeker's profile."""
    permission_classes = [IsSeeker]

    def get_queryset(self):
        return self.serializer_class.Meta.model.objects.filter(profile=self.request.user.seeker_profile)

    def perform_create(self, serializer):
        serializer.save(profile=self.request.user.seeker_profile)


class Dated(serializers.ModelSerializer):
    def validate(self, data):
        start, end = data.get("start_date"), data.get("end_date")
        if start and end and end < start:
            raise serializers.ValidationError("End date cannot be before start date.")
        return data


class EducationSerializer(Dated):
    class Meta:
        model, exclude = Education, ["profile"]


class ExperienceSerializer(Dated):
    class Meta:
        model, exclude = Experience, ["profile"]


class LicenceSerializer(serializers.ModelSerializer):
    licence_name = serializers.CharField(source="licence.name", read_only=True)

    class Meta:
        model, exclude = SeekerLicence, ["profile"]

    def validate_licence(self, value):
        profile = self.context["request"].user.seeker_profile
        if not self.instance and profile.licences.filter(licence=value).exists():
            raise serializers.ValidationError("You have already added this licence.")
        return value


class Educations(Owned):
    serializer_class = EducationSerializer


class Experiences(Owned):
    serializer_class = ExperienceSerializer


class Licences(Owned):
    serializer_class = LicenceSerializer
