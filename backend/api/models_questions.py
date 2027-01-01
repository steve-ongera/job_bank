from django.db import models

from .models import Application, Job, Timestamped


class JobQuestion(Timestamped):
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name="questions")
    text = models.CharField(max_length=300)
    kind = models.CharField(max_length=10, choices=[
        ("short", "Short answer"), ("long", "Long answer"), ("yesno", "Yes or no"),
        ("choice", "Pick one"), ("number", "Number")])
    options = models.JSONField(default=list, blank=True)
    required = models.BooleanField(default=True)
    position = models.PositiveIntegerField(default=0)

    class Meta(Timestamped.Meta):
        ordering = ["position", "id"]


class ApplicationAnswers(models.Model):
    """A copy of each question with its answer, so later edits do not change old applications."""
    application = models.OneToOneField(Application, on_delete=models.CASCADE, related_name="answers")
    items = models.JSONField(default=list)
