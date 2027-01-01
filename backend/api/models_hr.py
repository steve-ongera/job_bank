from django.conf import settings
from django.db import models

from .models import Application, Job, Timestamped


class HrProfile(Timestamped):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="hr_profile")
    phone = models.CharField(max_length=30, blank=True)
    is_approved = models.BooleanField(default=True)


class JobAssignment(Timestamped):
    job = models.OneToOneField(Job, on_delete=models.CASCADE, related_name="assignment")
    recruiter = models.ForeignKey(HrProfile, on_delete=models.CASCADE, related_name="assignments")


class Shortlist(Timestamped):
    """A candidate the recruiter has sent to the employer."""
    application = models.OneToOneField(Application, on_delete=models.CASCADE, related_name="shortlist")


def role_of(user):
    if user.is_staff:
        return "admin"
    for role, attr in (("hr", "hr_profile"), ("employer", "employer_profile"), ("seeker", "seeker_profile")):
        profile = getattr(user, attr, None)
        if profile:
            return role if getattr(profile, "is_approved", True) else "pending"
    return None


from . import models_offers  # noqa: E402,F401
from . import models_comms  # noqa: E402,F401
from . import models_inbox  # noqa: E402,F401
from . import models_recruit  # noqa: E402,F401
from . import models_setup  # noqa: E402,F401
from . import models_docs  # noqa: E402,F401
from . import models_extras  # noqa: E402,F401
from . import models_profile  # noqa: E402,F401
from . import models_questions  # noqa: E402,F401
