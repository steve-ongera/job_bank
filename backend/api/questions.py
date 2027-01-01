import json
import re

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.core.files.base import ContentFile
from rest_framework import permissions
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from .apply import APPLY_AT, completion, guesses, read_text
from .hiring import scope
from .models import Application, Job, cv_validators
from .models_questions import ApplicationAnswers, JobQuestion
from .views import PublicPostThrottle


class CvReadThrottle(AnonRateThrottle):
    scope, rate = "cv_read", "20/hour"

KINDS = ("short", "long", "yesno", "choice", "number")


def bad(message, status=400):
    return Response({"detail": message}, status=status)


def listed(job):
    return list(job.questions.values("id", "text", "kind", "options", "required"))


def owns(user, job):
    if user.is_staff:
        return True
    profile = getattr(user, "employer_profile", None)
    return bool(profile and profile.is_approved and profile.company_id == job.company_id)


@api_view(["GET", "PUT"])
@permission_classes([permissions.AllowAny])
def questions(request, slug):
    job = get_object_or_404(Job, slug=slug)
    if request.method == "PUT":
        if not owns(request.user, job):
            return bad("You cannot edit this job.", 403)
        rows = request.data.get("questions")
        if not isinstance(rows, list) or len(rows) > 20:
            return bad("Send up to 20 questions.")
        new = []
        for position, row in enumerate(rows):
            row = row if isinstance(row, dict) else {}
            text, kind = str(row.get("text", "")).strip()[:300], row.get("kind")
            options = [str(o).strip()[:100] for o in row.get("options") or [] if str(o).strip()]
            if not text or kind not in KINDS or (kind == "choice" and len(options) < 2):
                return bad(f"Question {position + 1} needs text, a type and, for Pick one, two options.")
            new.append(JobQuestion(job=job, text=text, kind=kind, options=options,
                                   required=bool(row.get("required")), position=position))
        with transaction.atomic():
            job.questions.all().delete()
            JobQuestion.objects.bulk_create(new)
    return Response(listed(job))


def read_answers(job, raw):
    try:
        given = json.loads(raw or "{}")
        assert isinstance(given, dict)
    except (ValueError, AssertionError):
        raise ValidationError("The answers could not be read.")
    items = []
    for q in job.questions.all():
        value = str(given.get(str(q.id), "")).strip()[:2000]
        if q.required and not value:
            raise ValidationError(f"Please answer: {q.text}")
        allowed = {"yesno": ["Yes", "No"], "choice": q.options}.get(q.kind)
        if value and ((allowed and value not in allowed) or (q.kind == "number" and not value.isdigit())):
            raise ValidationError(f"Invalid answer for: {q.text}")
        items.append({"question": q.text, "answer": value})
    return items


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([PublicPostThrottle])
def apply_to_job(request, slug):
    """One endpoint for website visitors and signed-in job seekers."""
    job = get_object_or_404(Job, slug=slug)
    data, user = request.data, request.user
    seeker = getattr(user, "seeker_profile", None)
    if not job.is_open:
        return bad("This job is closed.")
    if seeker:
        percent = completion(seeker)[0]
        if percent < APPLY_AT:
            return bad(f"Complete at least {APPLY_AT}% of your profile first.")
    email = user.email if seeker else str(data.get("email", "")).strip().lower()
    name = str(data.get("full_name") or (user.get_full_name() if seeker else "")).strip()[:140]
    phone = str(data.get("phone") or (seeker.phone if seeker else "")).strip()[:30]
    years = str(data.get("experience_years", seeker.experience_years if seeker else 0))
    upload = request.FILES.get("cv")
    try:
        validate_email(email)
        items = read_answers(job, data.get("answers"))
        if upload:
            for check in cv_validators:
                check(upload)
    except ValidationError as error:
        return bad(" ".join(error.messages))
    if not name or not phone:
        return bad("Name and phone are required.")
    if not upload and not (seeker and seeker.cv):
        return bad("Attach your CV.")
    if Application.objects.filter(job=job, email__iexact=email).exists():
        return bad("You have already applied for this job.")
    with transaction.atomic():
        item = Application(job=job, applicant=user if seeker else None, full_name=name, email=email, phone=phone,
                           experience_years=min(int(years), 60) if years.isdigit() else 0,
                           cover_letter=str(data.get("cover_letter", ""))[:4000])
        if upload:
            item.cv = upload
        else:
            with seeker.cv.open("rb") as source:
                item.cv.save(seeker.cv.name.rsplit("/", 1)[-1], ContentFile(source.read()), save=False)
        item.save()
        ApplicationAnswers.objects.create(application=item, items=items)
    return Response({"detail": "Application sent."}, status=201)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def job_answers(request, slug):
    _, mine = scope(request.user, "admin", "employer", "hr")
    rows = ApplicationAnswers.objects.filter(application__in=mine.filter(job__slug=slug)).select_related("application")
    return Response([{"id": r.application_id, "candidate": r.application.full_name, "items": r.items} for r in rows])


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CvReadThrottle])
def read_cv(request):
    """Suggest form values from a CV. Nothing is saved."""
    file = request.FILES.get("cv")
    if not file:
        return bad("Choose a file.")
    try:
        for check in cv_validators:
            check(file)
    except ValidationError as error:
        return bad(" ".join(error.messages))
    text = read_text(file)
    found = guesses(text) if text.strip() else {}
    email = re.search(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", text)
    name = next((line.strip() for line in text.splitlines() if line.strip()), "")
    if name.lower() in ("curriculum vitae", "resume", "cv") or not re.fullmatch(r"[^\W\d_]+(?:[ .'-]+[^\W\d_]+){1,4}\.?", name):
        name = ""
    return Response({"readable": bool(text.strip()), "full_name": name.title() if name.isupper() else name,
                     "email": email.group() if email else "", "phone": found.get("phone", ""),
                     "experience_years": found.get("experience_years", "")})
