from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from .models import Application, SeekerProfile, Timestamped


class Visibility(Timestamped):
    """Opt-in: a seeker appears in the candidate database only if searchable is on."""
    profile = models.OneToOneField(SeekerProfile, on_delete=models.CASCADE, related_name="visibility")
    searchable = models.BooleanField(default=False)


class Assessment(Timestamped):
    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="assessments")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL)
    kind = models.CharField(max_length=10, choices=[("screening", "Screening"), ("interview", "Interview")])
    score = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    recommendation = models.CharField(max_length=10, choices=[("recommend", "Recommend"), ("hold", "Hold"), ("reject", "Do not recommend")])
    comments = models.TextField(blank=True)


class Task(Timestamped):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="tasks")
    title = models.CharField(max_length=200)
    due_date = models.DateField()
    done = models.BooleanField(default=False)
