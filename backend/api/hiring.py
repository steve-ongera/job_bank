"""Shortlists, interviews, offers and placements. Each role only sees its own records."""
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from .models import Application, ApplicationStatusLog, Interview
from .models_hr import role_of
from .models_inbox import send
from .models_offers import JobOffer

ALL_ROLES = ("admin", "employer", "hr", "seeker")


def scope(user, *allowed):
    role = role_of(user)
    if role not in (allowed or ALL_ROLES):
        raise PermissionDenied()
    items = Application.objects.select_related("job__company")
    if role == "employer":
        items = items.filter(job__company=user.employer_profile.company).filter(
            Q(job__assignment__isnull=True) | Q(shortlist__isnull=False))
    elif role == "hr":
        items = items.filter(job__assignment__recruiter__user=user)
    elif role == "seeker":
        items = items.filter(Q(applicant=user) | Q(email__iexact=user.email))
    return role, items


def set_status(item, status, user):
    item.status = status
    item.save()
    ApplicationStatusLog.objects.create(application=item, status=status, changed_by=user)


def tell(item, subject, text):
    key = "offer" if "offer" in subject else "interview"
    send(key, item.email, subject, "Hello {name},\n\n{details}\n\nAeroMarine", name=item.full_name, job=item.job, details=text)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def pipeline(request):
    role, items = scope(request.user)
    person = lambda a: {"application": a.id, "candidate": a.full_name, "job": str(a.job)}
    return Response({
        "candidates": [person(a) for a in items.exclude(status__in=["rejected", "hired"])],
        "shortlisted": [{**person(a), "id": a.id, "email": a.email} for a in items.filter(status="shortlisted")],
        "interviews": [{**person(i.application), "id": i.id, "when": i.scheduled_at, "where": i.venue_or_link or i.get_mode_display()}
                       for i in Interview.objects.filter(application__in=items).select_related("application__job__company").order_by("scheduled_at")],
        "offers": [{**person(o.application), "id": o.id, "salary": f"{o.currency} {o.salary:,}", "start": o.start_date,
                    "status": o.status, "message": o.message}
                   for o in JobOffer.objects.filter(application__in=items).select_related("application__job__company")],
        "placements": [{**person(a), "id": a.id, "email": a.email} for a in items.filter(status="hired")],
    })


class OfferSerializer(serializers.Serializer):
    application = serializers.IntegerField()
    salary = serializers.IntegerField(min_value=1)
    start_date = serializers.DateField()
    message = serializers.CharField(required=False, allow_blank=True, max_length=4000)


class InterviewSerializer(serializers.Serializer):
    application = serializers.IntegerField()
    scheduled_at = serializers.DateTimeField()
    venue_or_link = serializers.CharField(max_length=250)

    def validate_scheduled_at(self, value):
        if value < timezone.now():
            raise serializers.ValidationError("Choose a future date and time.")
        return value


def checked(request, serializer):
    """Validate the form and make sure the candidate belongs to this employer."""
    form = serializer(data=request.data)
    form.is_valid(raise_exception=True)
    data = dict(form.validated_data)
    _, items = scope(request.user, "employer")
    return get_object_or_404(items.exclude(status__in=["rejected", "hired"]), pk=data.pop("application")), data


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
@transaction.atomic
def make_offer(request):
    item, data = checked(request, OfferSerializer)
    JobOffer.objects.update_or_create(application=item, defaults={**data, "status": "sent"})
    set_status(item, "offered", request.user)
    transaction.on_commit(lambda: tell(item, "You have a job offer", f"Sign in to reply to your offer for {item.job}."))
    return Response(status=201)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def schedule(request):
    item, data = checked(request, InterviewSerializer)
    Interview.objects.create(application=item, **data)
    set_status(item, "interview", request.user)
    when = timezone.localtime(data["scheduled_at"]).strftime("%d %b %Y at %H:%M %Z")
    tell(item, "Interview invitation", f"Interview for {item.job}: {when}. Venue or link: {data['venue_or_link']}")
    return Response(status=201)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
@transaction.atomic
def respond(request, pk):
    role, items = scope(request.user, "seeker", "employer")
    offer = get_object_or_404(JobOffer.objects.select_for_update().filter(application__in=items), pk=pk)
    answer = request.data.get("answer")
    allowed = ("accepted", "declined") if role == "seeker" else ("withdrawn",)
    if offer.status != "sent" or answer not in allowed:
        return Response({"detail": "This offer can no longer be changed that way."}, status=400)
    offer.status = answer
    offer.save()
    set_status(offer.application, "hired" if answer == "accepted" else "shortlisted", request.user)
    return Response(status=204)
