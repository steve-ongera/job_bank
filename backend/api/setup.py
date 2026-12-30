"""Administrator setup pages."""
from django.contrib.auth import get_user_model
from rest_framework import mixins, permissions, serializers, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from . import audit
from .models_setup import Lookup, PlatformSetting

User = get_user_model()


class SeekerSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="get_full_name", read_only=True)
    city = serializers.CharField(source="seeker_profile.city", read_only=True)

    class Meta:
        model, fields = User, ["id", "name", "email", "city", "is_active", "date_joined"]
        read_only_fields = ["email", "date_joined"]


class Seekers(mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    serializer_class, permission_classes = SeekerSerializer, [permissions.IsAdminUser]

    def get_queryset(self):
        return User.objects.filter(seeker_profile__isnull=False, is_staff=False).select_related("seeker_profile").order_by("-date_joined")

    def perform_update(self, serializer):
        user = serializer.save()
        if not user.is_active:
            Token.objects.filter(user=user).delete()
        audit.log("user_enabled" if user.is_active else "user_disabled", request=self.request, target=user)


class LookupSerializer(serializers.ModelSerializer):
    class Meta:
        model, fields = Lookup, ["id", "kind", "name", "is_active"]


class Lookups(viewsets.ModelViewSet):
    queryset, serializer_class, permission_classes = Lookup.objects.all(), LookupSerializer, [permissions.IsAdminUser]


class SettingSerializer(serializers.ModelSerializer):
    class Meta:
        model, exclude = PlatformSetting, ["id"]


@api_view(["GET", "PATCH"])
@permission_classes([permissions.IsAdminUser])
def platform_settings(request):
    item = PlatformSetting.current()
    if request.method == "PATCH":
        form = SettingSerializer(item, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        form.save()
    return Response(SettingSerializer(item).data)
