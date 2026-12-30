"""api/occasions.py: seasonal decorations for the search bar."""
from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from .models import Occasion


class OccasionSerializer(serializers.ModelSerializer):
    # allow_null lets the admin remove an uploaded image
    left_image = serializers.ImageField(required=False, allow_null=True)
    right_image = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model, fields = Occasion, "__all__"

    def validate(self, data):
        start = data.get("start_date", getattr(self.instance, "start_date", None))
        end = data.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError("End date cannot be before start date.")
        return data


class Occasions(viewsets.ModelViewSet):
    queryset = Occasion.objects.all()
    serializer_class, permission_classes = OccasionSerializer, [permissions.IsAdminUser]


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def current_occasion(request):
    """The newest switched-on occasion whose dates include today, or an empty object."""
    today = timezone.localdate()
    item = (Occasion.objects.filter(is_active=True)
            .filter(Q(start_date__isnull=True) | Q(start_date__lte=today))
            .filter(Q(end_date__isnull=True) | Q(end_date__gte=today))
            .first())
    return Response(OccasionSerializer(item).data if item else {})