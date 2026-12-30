from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import mixins, permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Application, ApplicationStatusLog
from .models_hr import HrProfile, JobAssignment, Shortlist
from .serializers import ApplicationSerializer
from .views import Applications

User = get_user_model()


class IsHr(permissions.BasePermission):
    def has_permission(self, request, view):
        profile = getattr(request.user, "hr_profile", None)
        return bool(profile and profile.is_approved)


class HrApplicationSerializer(ApplicationSerializer):
    shared = serializers.SerializerMethodField()

    class Meta(ApplicationSerializer.Meta):
        exclude = ["applicant", "cv"]
        extra_kwargs = {}
        read_only_fields = ["job", "full_name", "email", "phone", "experience_years", "cover_letter"]

    def get_shared(self, item):
        return hasattr(item, "shortlist")

    def validate(self, data):
        return data


class HrApplications(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    serializer_class, permission_classes = HrApplicationSerializer, [IsHr]
    perform_update = Applications.perform_update
    cv = Applications.cv

    def get_queryset(self):
        return Application.objects.filter(
            job__assignment__recruiter__user=self.request.user).select_related("job__company", "shortlist")

    @action(detail=True, methods=["post"])
    def share(self, request, pk=None):
        item = self.get_object()
        with transaction.atomic():
            Shortlist.objects.get_or_create(application=item)
            if item.status in ("received", "reviewing"):
                item.status = "shortlisted"
                item.save()
                ApplicationStatusLog.objects.create(application=item, status=item.status, changed_by=request.user)
        return Response(status=204)


class RecruiterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", max_length=150)
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model, fields = HrProfile, ["id", "email", "password", "phone", "is_approved"]

    def validate(self, data):
        if not self.instance:
            email = data["user"]["email"].lower()
            if User.objects.filter(username__iexact=email).exists():
                raise serializers.ValidationError("An account with this email already exists.")
            if not data.get("password"):
                raise serializers.ValidationError("Password is required.")
            validate_password(data["password"])
        return data

    @transaction.atomic
    def create(self, data):
        email = data.pop("user")["email"].lower()
        user = User.objects.create_user(email, email, data.pop("password"))
        return HrProfile.objects.create(user=user, **data)

    def update(self, item, data):
        data.pop("user", None)       # email and password are not changed here
        data.pop("password", None)
        return super().update(item, data)


class Recruiters(viewsets.ModelViewSet):
    queryset = HrProfile.objects.select_related("user")
    serializer_class, permission_classes = RecruiterSerializer, [permissions.IsAdminUser]


class AssignmentSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source="job.__str__", read_only=True)
    recruiter_email = serializers.CharField(source="recruiter.user.email", read_only=True)

    class Meta:
        model, fields = JobAssignment, ["id", "job", "recruiter", "job_title", "recruiter_email"]


class Assignments(viewsets.ModelViewSet):
    queryset = JobAssignment.objects.select_related("job__company", "recruiter__user")
    serializer_class, permission_classes = AssignmentSerializer, [permissions.IsAdminUser]
