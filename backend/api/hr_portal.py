from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .hiring import tell
from .models import Application, ApplicationStatusLog, Interview, Job
from .recruiting import IsHr
from .serializers import JobSerializer


def my_jobs(user):
    return Job.objects.filter(assignment__recruiter__user=user)


def my_interviews(user):
    return Interview.objects.filter(application__job__assignment__recruiter__user=user)


class HrJobs(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class, permission_classes = JobSerializer, [IsHr]

    def get_queryset(self):
        return my_jobs(self.request.user).select_related("company")


class InterviewSerializer(serializers.ModelSerializer):
    candidate = serializers.CharField(source="application.full_name", read_only=True)
    job_title = serializers.CharField(source="application.job.__str__", read_only=True)

    class Meta:
        model = Interview
        fields = ["id", "application", "candidate", "job_title", "scheduled_at", "mode", "venue_or_link", "notes"]

    def validate_application(self, item):
        if not my_jobs(self.context["request"].user).filter(pk=item.job_id).exists():
            raise serializers.ValidationError("This candidate is not assigned to you.")
        return item

    def validate_scheduled_at(self, value):
        if value < timezone.now():
            raise serializers.ValidationError("Choose a future date and time.")
        return value


class HrInterviews(viewsets.ModelViewSet):
    serializer_class, permission_classes = InterviewSerializer, [IsHr]

    def get_queryset(self):
        return my_interviews(self.request.user).select_related("application__job__company")

    def perform_create(self, serializer):
        interview = serializer.save()
        item = interview.application
        when = timezone.localtime(interview.scheduled_at).strftime("%d %b %Y at %H:%M %Z")
        tell(item, "Interview invitation", f"Interview for {item.job}: {when}. {interview.venue_or_link}")
        if item.status != "interview":
            item.status = "interview"
            item.save()
            ApplicationStatusLog.objects.create(application=item, status="interview", changed_by=self.request.user)


@api_view(["GET"])
@permission_classes([IsHr])
def hr_reports(request):
    jobs = my_jobs(request.user).select_related("company")
    apps = Application.objects.filter(job__in=jobs)
    per_job = jobs.annotate(
        total=Count("applications"),
        sent=Count("applications__shortlist"),
        hired=Count("applications", filter=Q(applications__status="hired")))
    upcoming = my_interviews(request.user).filter(scheduled_at__gte=timezone.now()).order_by("scheduled_at")
    return Response({
        "totals": {"Assigned jobs": jobs.count(), "Applications": apps.count(),
                   "Awaiting review": apps.filter(status="received").count(),
                   "Sent to employers": apps.filter(shortlist__isnull=False).count(),
                   "Upcoming interviews": upcoming.count(), "Hired": apps.filter(status="hired").count()},
        "by_status": {label: apps.filter(status=key).count() for key, label in Application.Status.choices},
        "by_job": [{"id": j.id, "job": str(j), "total": j.total, "sent": j.sent, "hired": j.hired} for j in per_job],
        "upcoming": InterviewSerializer(upcoming.select_related("application__job__company")[:5], many=True).data,
    })
