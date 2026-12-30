"""FlyJobs data model: accounts, companies, jobs, applications, candidate records and website content."""
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator, MaxValueValidator
from django.db import models
from django.utils import timezone
from django.utils.text import slugify

User = settings.AUTH_USER_MODEL
MAX_CV_BYTES = 5 * 1024 * 1024


def validate_file_size(file):
    if file.size > MAX_CV_BYTES:
        raise ValidationError("File must be 5 MB or smaller.")


cv_validators = [FileExtensionValidator(["pdf", "doc", "docx"]), validate_file_size]


class Sector(models.TextChoices):
    AVIATION = "aviation", "Aviation"
    MARINE = "marine", "Marine"


class JobType(models.TextChoices):
    FULL_TIME = "Full time", "Full time"
    PART_TIME = "Part time", "Part time"
    CONTRACT = "Contract", "Contract"
    INTERNSHIP = "Internship", "Internship"
    ROTATION = "Rotation", "Rotation"


class ExperienceLevel(models.TextChoices):
    ENTRY = "entry", "Entry level"
    MID = "mid", "Mid level"
    SENIOR = "senior", "Senior"
    COMMAND = "command", "Captain / Chief"


class EducationLevel(models.TextChoices):
    CERTIFICATE = "certificate", "Certificate"
    DIPLOMA = "diploma", "Diploma"
    DEGREE = "degree", "Degree"
    MASTERS = "masters", "Masters or higher"


class Timestamped(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
        ordering = ["-created_at", "-id"]


class Slugged(Timestamped):
    """SEO slug, generated once so indexed URLs stay stable."""
    slug = models.SlugField(max_length=220, unique=True, blank=True)

    class Meta(Timestamped.Meta):
        abstract = True

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(str(self))[:200] or "item"
            slug, number = base, 2
            while type(self).objects.filter(slug=slug).exists():
                slug, number = f"{base}-{number}", number + 1
            self.slug = slug
        super().save(*args, **kwargs)


class Licence(Slugged):
    """Professional licence or certificate, e.g. ATPL or STCW."""
    name = models.CharField(max_length=120, unique=True)
    sector = models.CharField(max_length=10, choices=Sector.choices)
    issuing_authority = models.CharField(max_length=120, blank=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name


def validate_logo_size(file):
    if file.size > 2 * 1024 * 1024:
        raise ValidationError("Logo must be 2 MB or smaller.")

    
class Company(Slugged):
    name = models.CharField(max_length=150)
    about = models.TextField(blank=True)
    sector = models.CharField(max_length=10, choices=Sector.choices, blank=True)
    website = models.URLField(blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=30, blank=True)
    address = models.CharField(max_length=200, blank=True)
    city = models.CharField(max_length=80, blank=True)
    country = models.CharField(max_length=80, default="Kenya")
    founded_year = models.PositiveIntegerField(null=True, blank=True)
    is_verified = models.BooleanField(default=False)

    logo = models.ImageField(
        upload_to="company_logos/", blank=True,
        validators=[FileExtensionValidator(["png", "jpg", "jpeg", "webp"]), validate_logo_size],
    )

    class Meta(Slugged.Meta):
        verbose_name_plural = "companies"

    def __str__(self):
        return self.name


class EmployerProfile(Timestamped):
    """Links a login to a company (used by the employer portal)."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="employer_profile")
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="recruiters")
    position = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    is_approved = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.user} ({self.company})"


class SeekerProfile(Timestamped):
    """Candidate details (used by the user portal)."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="seeker_profile")
    headline = models.CharField(max_length=160, blank=True)
    summary = models.TextField(blank=True)
    phone = models.CharField(max_length=30, blank=True)
    city = models.CharField(max_length=80, blank=True)
    nationality = models.CharField(max_length=80, blank=True)
    sector = models.CharField(max_length=10, choices=Sector.choices, blank=True)
    experience_years = models.PositiveIntegerField(default=0, validators=[MaxValueValidator(60)])
    education_level = models.CharField(max_length=20, choices=EducationLevel.choices, blank=True)
    cv = models.FileField(upload_to="profiles/cv/", blank=True, validators=cv_validators)
    open_to_work = models.BooleanField(default=True)

    def __str__(self):
        return str(self.user)


class Education(Timestamped):
    profile = models.ForeignKey(SeekerProfile, on_delete=models.CASCADE, related_name="education")
    institution = models.CharField(max_length=160)
    qualification = models.CharField(max_length=160)
    level = models.CharField(max_length=20, choices=EducationLevel.choices)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"{self.qualification}, {self.institution}"


class Experience(Timestamped):
    profile = models.ForeignKey(SeekerProfile, on_delete=models.CASCADE, related_name="experience")
    employer = models.CharField(max_length=160)
    role = models.CharField(max_length=160)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    duties = models.TextField(blank=True)

    def clean(self):
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValidationError("End date cannot be before start date.")

    def __str__(self):
        return f"{self.role} at {self.employer}"


class SeekerLicence(Timestamped):
    profile = models.ForeignKey(SeekerProfile, on_delete=models.CASCADE, related_name="licences")
    licence = models.ForeignKey(Licence, on_delete=models.PROTECT)
    number = models.CharField(max_length=80, blank=True)
    issued_on = models.DateField(null=True, blank=True)
    expires_on = models.DateField(null=True, blank=True)

    class Meta(Timestamped.Meta):
        constraints = [models.UniqueConstraint(fields=["profile", "licence"], name="one_licence_per_profile")]

    @property
    def is_expired(self):
        return bool(self.expires_on and self.expires_on < timezone.localdate())

    def __str__(self):
        return f"{self.profile}: {self.licence}"


class Job(Slugged):
    title = models.CharField(max_length=180)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="jobs")
    sector = models.CharField(max_length=10, choices=Sector.choices)
    field = models.CharField(max_length=80)
    location = models.CharField(max_length=80)
    job_type = models.CharField(max_length=40, choices=JobType.choices, default=JobType.FULL_TIME)
    experience_level = models.CharField(max_length=10, choices=ExperienceLevel.choices, default=ExperienceLevel.MID)
    min_experience_years = models.PositiveIntegerField(default=0, validators=[MaxValueValidator(60)])
    education_level = models.CharField(max_length=20, choices=EducationLevel.choices, blank=True)
    vacancies = models.PositiveIntegerField(default=1)
    description = models.TextField()
    responsibilities = models.TextField(blank=True)
    requirements = models.TextField(blank=True)
    benefits = models.TextField(blank=True)
    required_licences = models.ManyToManyField(Licence, blank=True, related_name="jobs")
    salary_min = models.PositiveIntegerField(null=True, blank=True)
    salary_max = models.PositiveIntegerField(null=True, blank=True)
    currency = models.CharField(max_length=3, default="KES")
    deadline = models.DateField(null=True, blank=True)
    featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    views = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"{self.title} at {self.company.name}"

    def clean(self):
        if self.salary_min and self.salary_max and self.salary_min > self.salary_max:
            raise ValidationError("Minimum salary cannot exceed maximum salary.")

    @property
    def is_open(self):
        return self.is_active and (not self.deadline or self.deadline >= timezone.localdate())


class Application(Timestamped):
    class Status(models.TextChoices):
        RECEIVED = "received", "Received"
        REVIEWING = "reviewing", "Reviewing"
        SHORTLISTED = "shortlisted", "Shortlisted"
        INTERVIEW = "interview", "Interview"
        OFFERED = "offered", "Offered"
        HIRED = "hired", "Hired"
        REJECTED = "rejected", "Rejected"

    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name="applications")
    applicant = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="applications")
    full_name = models.CharField(max_length=140)
    email = models.EmailField()
    phone = models.CharField(max_length=30)
    experience_years = models.PositiveIntegerField(default=0, validators=[MaxValueValidator(60)])
    cover_letter = models.TextField(blank=True)
    cv = models.FileField(upload_to="applications/cv/", validators=cv_validators)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.RECEIVED)
    admin_notes = models.TextField(blank=True)

    class Meta(Timestamped.Meta):
        constraints = [models.UniqueConstraint(fields=["job", "email"], name="one_application_per_email")]

    def __str__(self):
        return f"{self.full_name} for {self.job}"


class ApplicationStatusLog(Timestamped):
    """Audit trail of status changes."""
    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="history")
    status = models.CharField(max_length=20, choices=Application.Status.choices)
    changed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)

    def __str__(self):
        return f"{self.application_id}: {self.status}"


class SavedJob(Timestamped):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="saved_jobs")
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name="saves")

    class Meta(Timestamped.Meta):
        constraints = [models.UniqueConstraint(fields=["user", "job"], name="one_save_per_user")]

    def __str__(self):
        return f"{self.user} saved {self.job}"


class Article(Slugged):
    title = models.CharField(max_length=180)
    body = models.TextField()

    def __str__(self):
        return self.title


class Subscriber(Timestamped):
    email = models.EmailField(unique=True)
    sector = models.CharField(max_length=10, choices=Sector.choices, blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.email


class ContactMessage(Timestamped):
    name = models.CharField(max_length=140)
    email = models.EmailField()
    subject = models.CharField(max_length=160)
    message = models.TextField(max_length=4000)
    is_handled = models.BooleanField(default=False)

    def __str__(self):
        return self.subject


class Interview(Timestamped):
    class Mode(models.TextChoices):
        ONSITE = "onsite", "On site"
        PHONE = "phone", "Phone"
        VIDEO = "video", "Video call"

    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="interviews")
    scheduled_at = models.DateTimeField()
    mode = models.CharField(max_length=10, choices=Mode.choices, default=Mode.ONSITE)
    venue_or_link = models.CharField(max_length=250, blank=True)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.application} on {self.scheduled_at:%d %b %Y %H:%M}"


# keep at the bottom: registers the ad/security models and connects the audit signals
from . import models_ops, audit  # noqa: E402,F401


def validate_decor_size(file):
    if file.size > 1024 * 1024:
        raise ValidationError("Image must be 1 MB or smaller.")


decor_validators = [FileExtensionValidator(["png", "webp", "gif"]), validate_decor_size]


class Occasion(Timestamped):
    name = models.CharField(max_length=80)
    theme = models.CharField(max_length=20, choices=[
        ("new-year", "New Year"), ("christmas", "Christmas"),
        ("jamhuri", "Jamhuri / Madaraka"), ("eid", "Eid")])
    greeting = models.CharField(max_length=120, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    logo_sparkle = models.BooleanField(default=True)
    left_image = models.ImageField(upload_to="occasions/", blank=True, validators=decor_validators)
    right_image = models.ImageField(upload_to="occasions/", blank=True, validators=decor_validators)

    def __str__(self):
        return self.name