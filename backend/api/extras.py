from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import FileResponse
from rest_framework import permissions, serializers, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response

from .models import EmployerProfile
from .models_extras import CompanyDocument, Course, Payment, Plan, Reference, Skill
from .portal import IsEmployer
from .seeker import Owned

User = get_user_model()


def simple(model_class, names, hidden=(), locked=()):
    class Meta:
        model, fields, read_only_fields = model_class, ["id", *names], list(locked)
        extra_kwargs = {name: {"write_only": True} for name in hidden}
    return type(f"{model_class.__name__}Simple", (serializers.ModelSerializer,), {"Meta": Meta})


class Skills(Owned):
    serializer_class = simple(Skill, ["name", "level"])


class References(Owned):
    serializer_class = simple(Reference, ["name", "relationship", "email", "phone"])


class StaffEdits(viewsets.ModelViewSet):
    """Signed-in users read; only staff change."""
    def get_permissions(self):
        safe = self.request.method in permissions.SAFE_METHODS
        return [permissions.IsAuthenticated() if safe else permissions.IsAdminUser()]


class Courses(StaffEdits):
    queryset, serializer_class = Course.objects.all(), simple(Course, ["title", "provider", "url"])


class Plans(StaffEdits):
    queryset, serializer_class = Plan.objects.all(), simple(Plan, ["name", "price", "days"])


class CompanyRecords(viewsets.ModelViewSet):
    """Employers add and see their company's records; only staff review them."""
    http_method_names = ["get", "post", "patch"]

    def get_permissions(self):
        if self.action == "partial_update":
            return [permissions.IsAdminUser()]
        if self.action == "create":
            return [IsEmployer()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        rows = self.serializer_class.Meta.model.objects.select_related("company").order_by("-created_at")
        if self.request.user.is_staff:
            return rows
        if not IsEmployer().has_permission(self.request, self):
            return rows.none()
        return rows.filter(company=self.request.user.employer_profile.company)


class DocumentSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)

    class Meta:
        model, fields = CompanyDocument, ["id", "title", "file", "status", "company_name"]
        extra_kwargs = {"file": {"write_only": True}}

    def validate(self, data):
        if not self.instance:
            data.pop("status", None)
        return data


class CompanyDocuments(CompanyRecords):
    serializer_class = DocumentSerializer

    def perform_create(self, serializer):
        serializer.save(company=self.request.user.employer_profile.company)

    def perform_update(self, serializer):
        item = serializer.save()
        item.company.is_verified = item.company.documents.filter(status="approved").exists()
        item.company.save()

    @action(detail=True)
    def file(self, request, pk=None):
        return FileResponse(self.get_object().file.open("rb"), as_attachment=True)


class PaymentSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)
    plan_name = serializers.CharField(source="plan.name", read_only=True)

    class Meta:
        model = Payment
        fields = ["id", "plan", "plan_name", "company_name", "amount", "reference", "status", "created_at"]
        read_only_fields = ["amount"]

    def validate_reference(self, value):
        return value.strip().upper()

    def validate(self, data):
        if not self.instance:
            data.pop("status", None)
        elif set(data) - {"status"}:
            raise serializers.ValidationError("Only the status can change.")
        return data


class Payments(CompanyRecords):
    serializer_class = PaymentSerializer

    def perform_create(self, serializer):
        serializer.save(company=self.request.user.employer_profile.company, amount=serializer.validated_data["plan"].price)


@api_view(["GET", "POST"])
@permission_classes([IsEmployer])
def team(request):
    company = request.user.employer_profile.company
    if request.method == "POST":
        email = str(request.data.get("email", "")).strip().lower()
        password = str(request.data.get("password", ""))
        if "@" not in email or User.objects.filter(username__iexact=email).exists():
            return Response({"detail": "Enter an email that has no account yet."}, status=400)
        try:
            validate_password(password)
        except ValidationError as error:
            return Response({"detail": " ".join(error.messages)}, status=400)
        with transaction.atomic():
            user = User.objects.create_user(email, email, password)
            EmployerProfile.objects.create(user=user, company=company, is_approved=True)
    return Response([{"id": p.id, "email": p.user.email, "you": p.user_id == request.user.id}
                     for p in company.recruiters.select_related("user")])


@api_view(["DELETE"])
@permission_classes([IsEmployer])
def remove_member(request, pk):
    # the profile is deleted, not disabled: a disabled one would hide the whole company publicly
    members = EmployerProfile.objects.filter(company=request.user.employer_profile.company).exclude(user=request.user)
    profile = members.filter(pk=pk).first()
    if profile:
        Token.objects.filter(user=profile.user).delete()
        profile.delete()
    return Response(status=204)
