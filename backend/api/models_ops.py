"""Ads, login security and the audit trail."""
import uuid

from django.conf import settings
from django.core.validators import FileExtensionValidator
from django.db import models
from django.utils import timezone

from .models import Timestamped


def validate_banner_size(file):
    from django.core.exceptions import ValidationError
    if file.size > 1024 * 1024:
        raise ValidationError("Banner must be 1 MB or smaller.")


class Ad(Timestamped):
    class Placement(models.TextChoices):
        HOME_TOP = "home_top", "Home: top banner"
        HOME_INLINE = "home_inline", "Home: between listings"
        HOME_SIDEBAR = "home_sidebar", "Home: sidebar"
        JOB_TOP = "job_top", "Job page: top banner"
        JOB_BOTTOM = "job_bottom", "Job page: bottom banner"

    class Kind(models.TextChoices):
        IMAGE = "image", "Direct banner"
        ADSENSE = "adsense", "Google AdSense unit"

    name = models.CharField(max_length=140)
    advertiser = models.CharField(max_length=140, blank=True)
    placement = models.CharField(max_length=20, choices=Placement.choices)
    kind = models.CharField(max_length=10, choices=Kind.choices, default=Kind.IMAGE)
    image = models.ImageField(upload_to="sponsored/", blank=True, validators=[
        FileExtensionValidator(["jpg", "jpeg", "png", "webp", "gif"]), validate_banner_size])
    link_url = models.URLField(blank=True)
    alt_text = models.CharField(max_length=160, blank=True)
    adsense_slot = models.CharField(max_length=30, blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="Amount charged, KES")
    starts_on = models.DateField(null=True, blank=True)
    ends_on = models.DateField(null=True, blank=True)
    weight = models.PositiveSmallIntegerField(default=1, help_text="Higher shows more often")
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class AdDailyStat(models.Model):
    """Totals only: nothing about the visitor is stored."""
    ad = models.ForeignKey(Ad, on_delete=models.CASCADE, related_name="stats")
    day = models.DateField(default=timezone.localdate)
    impressions = models.PositiveIntegerField(default=0)
    clicks = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["ad", "day"], name="one_stat_per_ad_day")]


class LoginGuard(models.Model):
    """Failed attempts per username, including unknown ones, so responses don't reveal which accounts exist."""
    identifier = models.CharField(max_length=254, unique=True)
    failures = models.PositiveSmallIntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def is_locked(self):
        return bool(self.locked_until and self.locked_until > timezone.now())


class LoginChallenge(models.Model):
    """A pending 2FA login. Only the hash of the code is kept."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    identifier = models.CharField(max_length=254)
    code_hash = models.CharField(max_length=128)
    expires_at = models.DateTimeField()
    sent_at = models.DateTimeField()
    sends = models.PositiveSmallIntegerField(default=1)
    used = models.BooleanField(default=False)


class AuditLog(models.Model):
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                              on_delete=models.DO_NOTHING, db_constraint=False, related_name="+")
    actor_label = models.CharField(max_length=254, blank=True)
    action = models.CharField(max_length=40, db_index=True)
    target_type = models.CharField(max_length=60, blank=True)
    target_id = models.CharField(max_length=64, blank=True)
    target_label = models.CharField(max_length=254, blank=True)
    changes = models.JSONField(default=dict, blank=True)
    ip = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=254, blank=True)
    path = models.CharField(max_length=254, blank=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise ValueError("Audit entries cannot be edited.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValueError("Audit entries cannot be deleted.")