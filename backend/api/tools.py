"""Recruiter tools. Every query is limited to the signed-in recruiter."""
from django.db.models import Q
from rest_framework import serializers, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .hiring import scope
from .hr_portal import my_interviews, my_jobs
from .models import SeekerProfile
from .models_recruit import Assessment, Task
from .recruiting import IsHr


@api_view(["GET"])
@permission_classes([IsHr])
def candidates(request):
    found = SeekerProfile.objects.filter(visibility__searchable=True, user__is_active=True)
    q = request.query_params.get("q", "").strip()[:60]
    if q:
        found = found.filter(Q(headline__icontains=q) | Q(city__icontains=q) | Q(licences__licence__name__icontains=q)
                             | Q(user__first_name__icontains=q) | Q(user__last_name__icontains=q)).distinct()
    found = found.select_related("user").prefetch_related("licences__licence")[:100]
    return Response([{
        "id": p.id, "name": p.user.get_full_name() or f"Candidate {p.id}", "headline": p.headline, "city": p.city,
        "sector": p.sector, "years": p.experience_years, "licences": [l.licence.name for l in p.licences.all()],
    } for p in found])


class AssessmentSerializer(serializers.ModelSerializer):
    candidate = serializers.CharField(source="application.full_name", read_only=True)
    job_title = serializers.CharField(source="application.job.__str__", read_only=True)

    class Meta:
        model = Assessment
        fields = ["id", "application", "candidate", "job_title", "kind", "score", "recommendation", "comments"]

    def validate_application(self, item):
        _, mine = scope(self.context["request"].user, "hr")
        if not mine.filter(pk=item.pk).exists():
            raise serializers.ValidationError("This candidate is not assigned to you.")
        return item


class Assessments(viewsets.ModelViewSet):
    serializer_class, permission_classes = AssessmentSerializer, [IsHr]

    def get_queryset(self):
        _, mine = scope(self.request.user, "hr")
        return Assessment.objects.filter(application__in=mine).select_related("application__job__company")

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model, fields = Task, ["id", "title", "due_date", "done"]


class Tasks(viewsets.ModelViewSet):
    serializer_class, permission_classes = TaskSerializer, [IsHr]

    def get_queryset(self):
        return Task.objects.filter(user=self.request.user).order_by("done", "due_date")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


@api_view(["GET"])
@permission_classes([IsHr])
def calendar(request):
    events = [{"date": i.scheduled_at, "kind": "Interview", "title": f"{i.application.full_name}, {i.application.job}"}
              for i in my_interviews(request.user).select_related("application__job__company")]
    events += [{"date": t.due_date, "kind": "Task", "title": t.title} for t in Task.objects.filter(user=request.user, done=False)]
    events += [{"date": j.deadline, "kind": "Job deadline", "title": str(j)}
               for j in my_jobs(request.user).exclude(deadline=None).select_related("company")]
    return Response(sorted(events, key=lambda e: str(e["date"])))
