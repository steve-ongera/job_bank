from django.contrib.auth import get_user_model
from django.db.models import Q
from django.db.models.functions import Lower
from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .hiring import scope
from .models_inbox import EmailTemplate, JobAlert, Message

User = get_user_model()


class SendThrottle(UserRateThrottle):
    scope, rate = "inbox", "60/min"


def contacts(user):
    """Who this user may write to: people connected through a job, admins, and anyone who wrote first."""
    role, items = scope(user)
    ids = set(User.objects.filter(is_staff=True).values_list("id", flat=True))
    ids |= set(Message.objects.filter(recipient=user).values_list("sender_id", flat=True))
    if role == "admin":
        ids |= set(User.objects.values_list("id", flat=True))
    elif role == "seeker":
        ids |= set(items.exclude(job__assignment=None).values_list("job__assignment__recruiter__user_id", flat=True))
    else:
        emails = [e.lower() for e in items.values_list("email", flat=True)]
        ids |= set(User.objects.annotate(low=Lower("email")).filter(low__in=emails, seeker_profile__isnull=False)
                   .values_list("id", flat=True))
        if role == "employer":
            ids |= set(items.model.objects.filter(job__company=user.employer_profile.company, job__assignment__isnull=False)
                       .values_list("job__assignment__recruiter__user_id", flat=True))
        else:
            ids |= set(items.values_list("job__company__recruiters__user_id", flat=True))
    return User.objects.filter(id__in=ids - {user.id, None}, is_active=True)


def label(user):
    profile = getattr(user, "employer_profile", None)
    if profile:
        return profile.company.name
    kind = "Admin" if user.is_staff else "Recruiter" if hasattr(user, "hr_profile") else "Candidate"
    return f"{user.get_full_name() or f'User {user.id}'} ({kind})"


@api_view(["GET", "POST"])
@permission_classes([permissions.IsAuthenticated])
@throttle_classes([SendThrottle])
def inbox(request):
    me = request.user
    if request.method == "POST":
        body = str(request.data.get("body", "")).strip()[:4000]
        to = str(request.data.get("to", ""))
        person = contacts(me).filter(id=to).first() if to.isdigit() else None
        if not body or not person:
            return Response({"detail": "Choose a contact and write a message."}, status=400)
        Message.objects.create(sender=me, recipient=person, body=body)
        return Response(status=201)
    messages = Message.objects.filter(Q(sender=me) | Q(recipient=me))[:200]
    return Response({
        "contacts": [{"id": u.id, "name": label(u)} for u in contacts(me)],
        "messages": [{"id": m.id, "with": m.recipient_id if m.sender_id == me.id else m.sender_id,
                      "mine": m.sender_id == me.id, "body": m.body, "at": m.created_at} for m in messages],
    })


class AlertSerializer(serializers.ModelSerializer):
    class Meta:
        model, exclude = JobAlert, ["user"]


class Alerts(viewsets.ModelViewSet):
    serializer_class, permission_classes = AlertSerializer, [permissions.IsAuthenticated]

    def get_queryset(self):
        return JobAlert.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        if not hasattr(self.request.user, "seeker_profile") or self.get_queryset().count() >= 10:
            raise serializers.ValidationError("You can have up to 10 alerts on a job seeker account.")
        serializer.save(user=self.request.user)


class TemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model, fields = EmailTemplate, ["id", "key", "subject", "body"]


class Templates(viewsets.ModelViewSet):
    queryset, serializer_class, permission_classes = EmailTemplate.objects.all(), TemplateSerializer, [permissions.IsAdminUser]
