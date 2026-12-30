from django.http import FileResponse
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from .models_profile import ProfileExtra
from .seeker import IsSeeker


class ExtraSerializer(serializers.ModelSerializer):
    class Meta:
        model, exclude = ProfileExtra, ["id", "profile"]


@api_view(["GET", "PATCH"])
@permission_classes([IsSeeker])
def extra(request):
    item = ProfileExtra.objects.get_or_create(profile=request.user.seeker_profile)[0]
    if request.method == "PATCH":
        form = ExtraSerializer(item, data=request.data, partial=True)
        form.is_valid(raise_exception=True)
        form.save()
    return Response(ExtraSerializer(item).data)


@api_view(["GET"])
@permission_classes([IsSeeker])
def my_cv(request, pk):
    """Always the signed-in seeker's own CV; pk is ignored."""
    cv = request.user.seeker_profile.cv
    if not cv:
        get_object_or_404(ProfileExtra, pk=0)
    return FileResponse(cv.open("rb"), as_attachment=True)
