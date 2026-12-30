from django.db import models

from .models import Application, Timestamped


class JobOffer(Timestamped):
    class Status(models.TextChoices):
        SENT = "sent", "Awaiting reply"
        ACCEPTED = "accepted", "Accepted"
        DECLINED = "declined", "Declined"
        WITHDRAWN = "withdrawn", "Withdrawn"

    application = models.OneToOneField(Application, on_delete=models.CASCADE, related_name="offer")
    salary = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="KES")
    start_date = models.DateField()
    message = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.SENT)
