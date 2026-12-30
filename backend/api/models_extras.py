from django.conf import settings
from django.core.validators import FileExtensionValidator
from django.db import models

from .models import Company, SeekerProfile, Timestamped, validate_file_size

REVIEW = [("pending", "Pending"), ("approved", "Approved"), ("rejected", "Rejected")]


class Skill(Timestamped):
    profile = models.ForeignKey(SeekerProfile, on_delete=models.CASCADE, related_name="skills")
    name = models.CharField(max_length=80)
    level = models.CharField(max_length=20, default="Intermediate")


class Reference(Timestamped):
    profile = models.ForeignKey(SeekerProfile, on_delete=models.CASCADE, related_name="references")
    name = models.CharField(max_length=120)
    relationship = models.CharField(max_length=120)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=30, blank=True)


class Course(Timestamped):
    title = models.CharField(max_length=160)
    provider = models.CharField(max_length=120)
    url = models.URLField(blank=True)


class CompanyDocument(Timestamped):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="documents")
    title = models.CharField(max_length=120)
    file = models.FileField(upload_to="companies/documents/", validators=[
        FileExtensionValidator(["pdf", "jpg", "jpeg", "png"]), validate_file_size])
    status = models.CharField(max_length=10, choices=REVIEW, default="pending")


class Plan(Timestamped):
    name = models.CharField(max_length=80, unique=True)
    price = models.PositiveIntegerField()
    days = models.PositiveIntegerField(default=30)


class Payment(Timestamped):
    company = models.ForeignKey(Company, on_delete=models.PROTECT, related_name="payments")
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT)
    amount = models.PositiveIntegerField()
    reference = models.CharField(max_length=40, unique=True)
    status = models.CharField(max_length=10, choices=REVIEW, default="pending")


class StaffRole(models.Model):
    """A staff member with a row here can use only the listed sections."""
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="staff_role")
    sections = models.JSONField(default=list)
