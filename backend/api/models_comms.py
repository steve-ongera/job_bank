"""In-app notifications, created automatically when hiring records change."""
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Application, ApplicationStatusLog, Timestamped
from .models_hr import JobAssignment
from .models_offers import JobOffer


class Notification(Timestamped):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    title = models.CharField(max_length=250)
    is_read = models.BooleanField(default=False)


def notify(users, title):
    Notification.objects.bulk_create([Notification(user=u, title=title[:250]) for u in users])


def employers_of(application):
    # managed jobs: the employer is not told about candidates who have not been sent to them
    if hasattr(application.job, "assignment") and not hasattr(application, "shortlist"):
        return []
    return [p.user for p in application.job.company.recruiters.filter(is_approved=True).select_related("user")]


@receiver(post_save, sender=Application)
def new_application(sender, instance, created, **kwargs):
    if created:
        notify(employers_of(instance), f"New application from {instance.full_name} for {instance.job}")
        if hasattr(instance.job, "assignment"):
            notify([instance.job.assignment.recruiter.user], f"New candidate for {instance.job}")


@receiver(post_save, sender=ApplicationStatusLog)
def status_changed(sender, instance, created, **kwargs):
    item = instance.application
    if created:
        users = get_user_model().objects.filter(email__iexact=item.email, seeker_profile__isnull=False)
        notify(users, f"Your application for {item.job} is now: {item.get_status_display()}")


@receiver(post_save, sender=JobOffer)
def offer_answered(sender, instance, created, **kwargs):
    if instance.status in ("accepted", "declined"):
        item = instance.application
        notify(employers_of(item), f"{item.full_name} {instance.status} the offer for {item.job}")


@receiver(post_save, sender=JobAssignment)
def job_assigned(sender, instance, created, **kwargs):
    if created:
        notify([instance.recruiter.user], f"You have been assigned: {instance.job}")
