"""Messages, job alerts and editable email templates."""
from django.conf import settings
from django.core.mail import send_mail
from django.db import models, transaction
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Job, Sector, Timestamped
from .models_comms import notify


class Message(Timestamped):
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_messages")
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="inbox_messages")
    body = models.TextField(max_length=4000)


class JobAlert(Timestamped):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="job_alerts")
    keyword = models.CharField(max_length=80, blank=True)
    location = models.CharField(max_length=80, blank=True)
    sector = models.CharField(max_length=10, choices=Sector.choices, blank=True)


class EmailTemplate(Timestamped):
    key = models.CharField(max_length=20, unique=True, choices=[
        ("interview", "Interview invitation"), ("offer", "Job offer"),
        ("job_alert", "Job alert"), ("reset", "Password reset")])
    subject = models.CharField(max_length=160)
    body = models.TextField()


def send(key, to, subject, body, **values):
    """Use the admin's template if there is one, otherwise the text given here."""
    template = EmailTemplate.objects.filter(key=key).first()
    if template:
        subject, body = template.subject, template.body
    for name, value in values.items():
        subject = subject.replace("{%s}" % name, str(value))
        body = body.replace("{%s}" % name, str(value))
    send_mail(" ".join(subject.split()), body, None, [to], fail_silently=True)


@receiver(post_save, sender=Job)
def alert_seekers(sender, instance, created, **kwargs):
    if not (created and instance.is_active):
        return
    text = f"{instance.title} {instance.field} {instance.company.name}".lower()
    users = {a.user for a in JobAlert.objects.filter(user__is_active=True).select_related("user")
             if a.keyword.lower() in text and a.location.lower() in instance.location.lower()
             and a.sector in ("", instance.sector)}
    notify(users, f"New job matching your alert: {instance}")

    def email():      # one email each, so addresses are never shared
        for user in users:
            send("job_alert", user.email, "A new job matches your alert", "Hello {name},\n\nNew vacancy: {job}",
                 name=user.first_name, job=instance)
    transaction.on_commit(email)


@receiver(post_save, sender=Message)
def new_message(sender, instance, created, **kwargs):
    if created:
        notify([instance.recipient], "You have a new message")
