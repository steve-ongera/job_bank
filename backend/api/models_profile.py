from django.db import models

from .models import SeekerProfile


class ProfileExtra(models.Model):
    profile = models.OneToOneField(SeekerProfile, on_delete=models.CASCADE, related_name="extra")
    job_field = models.CharField(max_length=80, blank=True)
    job_location = models.CharField(max_length=80, blank=True)
    hobbies = models.TextField(blank=True, max_length=1000)
    awards = models.TextField(blank=True, max_length=2000)
    links = models.TextField(blank=True, max_length=1000)
