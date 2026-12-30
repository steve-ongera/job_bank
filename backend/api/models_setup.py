from django.db import models

from .models import Timestamped


class Lookup(Timestamped):
    kind = models.CharField(max_length=20, choices=[
        ("category", "Job category"), ("specialisation", "Specialisation"), ("location", "Location")])
    name = models.CharField(max_length=80)
    is_active = models.BooleanField(default=True)

    class Meta(Timestamped.Meta):
        ordering = ["kind", "name"]
        constraints = [models.UniqueConstraint(fields=["kind", "name"], name="one_lookup_name_per_kind")]


class PlatformSetting(models.Model):
    """A single row, always with id 1."""
    site_name = models.CharField(max_length=80, default="AeroMarine")
    support_email = models.EmailField(blank=True)
    support_phone = models.CharField(max_length=30, blank=True)
    allow_seeker_signup = models.BooleanField(default=True)
    allow_employer_signup = models.BooleanField(default=True)

    @classmethod
    def current(cls):
        return cls.objects.get_or_create(pk=1)[0]
