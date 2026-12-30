"""Section permissions for staff. Enabled in settings.py as the authentication class."""
from django.contrib.auth import get_user_model
from rest_framework import permissions
from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models_extras import StaffRole

SECTIONS = {
    "recruitment": ["jobs", "companies", "applications", "documents", "hiring", "admin/employers", "admin/recruiters",
                    "admin/assignments", "admin/seekers", "company-documents"],
    "content": ["articles", "admin/occasions", "subscribers", "messages"],
    "revenue": ["admin/ads", "billing"],
    "security": ["admin/users", "admin/audit", "admin/security"],
    "system": ["admin/settings", "admin/lookups", "admin/email-templates", "courses", "admin/reports"],
}
ALWAYS = ["auth", "account", "inbox", "admin/stats", "occasion", "sponsored"]


class RoleTokenAuthentication(TokenAuthentication):
    def authenticate(self, request):
        result = super().authenticate(request)
        if result:
            user = result[0]
            role = getattr(user, "staff_role", None) if user.is_staff and not user.is_superuser else None
            if role:
                allowed = ALWAYS + [p for s in role.sections for p in SECTIONS.get(s, [])]
                if not any(request.path.startswith(f"/api/{p}/") for p in allowed):
                    raise PermissionDenied("Your role does not include this section.")
        return result


class IsSuperUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_superuser


@api_view(["GET", "POST"])
@permission_classes([IsSuperUser])
def staff_roles(request):
    staff = get_user_model().objects.filter(is_staff=True, is_superuser=False)
    if request.method == "POST":
        user = staff.filter(id=request.data.get("user")).first()
        chosen = [s for s in request.data.get("sections", []) if s in SECTIONS]
        if not user:
            return Response({"detail": "Choose a staff member."}, status=400)
        if chosen:
            StaffRole.objects.update_or_create(user=user, defaults={"sections": chosen})
        else:
            StaffRole.objects.filter(user=user).delete()      # no sections ticked: full staff access
    return Response({"sections": list(SECTIONS), "staff": [
        {"id": u.id, "name": u.email or u.username, "sections": getattr(u, "staff_role", None) and u.staff_role.sections}
        for u in staff.select_related("staff_role")]})
