"""CV reading, documents, profile completion, job matching and applying from the portal."""
import re

from django.core.files.base import ContentFile
from django.http import FileResponse
from rest_framework import permissions, serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from .hiring import scope
from .models import Application, Job, Licence, SeekerLicence, cv_validators
from .models_docs import SeekerDocument
from .models_setup import Lookup
from .seeker import IsSeeker, my_applications


APPLY_AT = 80      # percent of the profile needed to apply; a CV is always required


def completion(profile):
    checks = [("CV", 20, profile.cv), ("Headline", 5, profile.headline), ("Summary", 10, profile.summary),
              ("Phone", 5, profile.phone), ("City", 5, profile.city), ("Nationality", 5, profile.nationality),
              ("Sector", 5, profile.sector), ("Education", 15, profile.education.exists()),
              ("Work experience", 20, profile.experience.exists()), ("Skills", 10, profile.skills.exists())]
    return sum(w for _, w, ok in checks if ok), [f"{n} (+{w}%)" for n, w, ok in checks if not ok]


def read_text(file):
    name = file.name.lower()
    try:
        if name.endswith(".pdf"):
            from pypdf import PdfReader
            return "\n".join(page.extract_text() or "" for page in PdfReader(file).pages[:10])
        if name.endswith(".docx"):
            from docx import Document
            return "\n".join(p.text for p in Document(file).paragraphs)
    except Exception:       # damaged or unusual files must not break the upload
        pass
    return ""


def guesses(text):
    low, lines = text.lower(), [l.strip() for l in text.splitlines() if l.strip()]
    found = {}
    phone = re.search(r"(?:\+254|\b0)[\s-]?[17]\d{2}[\s-]?\d{3}[\s-]?\d{3}\b", text)
    years = re.search(r"\b(\d{1,2})\+?\s*years", low)
    if phone:
        found["phone"] = phone.group()
    if years and int(years.group(1)) <= 60:
        found["experience_years"] = int(years.group(1))
    cities = list(Lookup.objects.filter(kind="location").values_list("name", flat=True)) + ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret"]
    found["city"] = next((c for c in cities if re.search(rf"\b{re.escape(c.lower())}\b", low)), "")
    found["nationality"] = "Kenyan" if "kenyan" in low else ""
    found["headline"] = next((l[:160] for l in lines[1:6] if len(l) < 70 and not re.search(r"[@\d:]", l)), "")
    about = re.search(r"(?:profile|summary|objective)\s*:?\s*\n(.{40,500}?)(?:\n\s*\n|\n[A-Z ]{5,}\n|$)", text, re.I | re.S)
    found["summary"] = " ".join(about.group(1).split()) if about else ""
    marine = len(re.findall(r"marine|vessel|ship|stcw|port\b", low))
    air = len(re.findall(r"aviation|aircraft|pilot|flight|airline", low))
    found["sector"] = "marine" if marine > air else "aviation" if air else ""
    return found


@api_view(["POST"])
@permission_classes([IsSeeker])
def upload_cv(request):
    profile, file = request.user.seeker_profile, request.FILES.get("cv")
    if not file:
        return Response({"detail": "Choose a file."}, status=400)
    for check in cv_validators:
        try:
            check(file)
        except Exception as error:
            return Response({"detail": " ".join(getattr(error, "messages", ["Invalid file."]))}, status=400)
    text = read_text(file)
    file.seek(0)
    profile.cv = file
    filled = []
    for key, value in guesses(text).items():
        if value and not getattr(profile, key):       # never overwrite what the person typed
            setattr(profile, key, value)
            filled.append(key.replace("_", " "))
    profile.save()
    for licence in Licence.objects.all():
        if re.search(rf"\b{re.escape(licence.name)}\b", text, re.I):
            SeekerLicence.objects.get_or_create(profile=profile, licence=licence)
    return Response({"filled": filled, "readable": bool(text.strip())})


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model, fields = SeekerDocument, ["id", "title", "file"]
        extra_kwargs = {"file": {"write_only": True}}


@api_view(["GET", "POST"])
@permission_classes([IsSeeker])
def documents(request):
    profile = request.user.seeker_profile
    if request.method == "POST":
        form = DocumentSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        if profile.documents.count() >= 20:
            return Response({"detail": "You can upload up to 20 documents."}, status=400)
        form.save(profile=profile)
    return Response(DocumentSerializer(profile.documents.all(), many=True).data)


@api_view(["DELETE"])
@permission_classes([IsSeeker])
def remove_document(request, pk):
    item = get_object_or_404(SeekerDocument, pk=pk, profile=request.user.seeker_profile)
    item.file.delete(save=False)
    item.delete()
    return Response(status=204)


def candidate_documents(user, application):
    _, mine = scope(user, "admin", "employer", "hr")
    item = get_object_or_404(mine, pk=application)
    return SeekerDocument.objects.filter(profile__user__email__iexact=item.email)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def application_documents(request, application):
    return Response(DocumentSerializer(candidate_documents(request.user, application), many=True).data)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def application_document(request, application, pk):
    item = get_object_or_404(candidate_documents(request.user, application), pk=pk)
    return FileResponse(item.file.open("rb"), as_attachment=True)


def words(*texts):
    skip = {"and", "the", "for", "with", "senior", "junior", "officer", "level", "of"}
    return {w for w in re.findall(r"[a-z]{3,}", " ".join(texts).lower()) if w not in skip}


@api_view(["GET"])
@permission_classes([IsSeeker])
def matches(request):
    profile = request.user.seeker_profile
    wanted = words(getattr(getattr(profile, "extra", None), "job_field", ""), profile.headline, *profile.experience.values_list("role", flat=True),
                   *profile.licences.values_list("licence__name", flat=True))
    scored = []
    for job in Job.objects.filter(is_active=True):
        score = 3 * len(wanted & words(job.title)) + len(wanted & words(job.field, job.requirements))
        if score:
            scored.append((score + (job.sector == profile.sector), job.id))
    percent, missing = completion(profile)
    return Response({"recommended": [i for _, i in sorted(scored, reverse=True)[:30]],
                     "applied": list(my_applications(request.user).values_list("job_id", flat=True)),
                     "completion": percent, "missing": missing,
                     "can_apply": bool(profile.cv) and percent >= APPLY_AT})


@api_view(["POST"])
@permission_classes([IsSeeker])
def apply(request, slug):
    user, profile = request.user, request.user.seeker_profile
    job = get_object_or_404(Job, slug=slug)
    percent, missing = completion(profile)
    if not profile.cv or percent < APPLY_AT:
        return Response({"detail": "Complete your profile first: " + ", ".join(missing)}, status=400)
    if not job.is_open:
        return Response({"detail": "This job is closed."}, status=400)
    if Application.objects.filter(job=job, email__iexact=user.email).exists():
        return Response({"detail": "You have already applied for this job."}, status=400)
    item = Application(job=job, applicant=user, full_name=str(request.data.get("full_name") or user.get_full_name() or user.email)[:140], email=user.email,
                       phone=str(request.data.get("phone") or profile.phone)[:30],
                       experience_years=min(int(y), 60) if (y := str(request.data.get("experience_years", ""))).isdigit() else profile.experience_years,
                       cover_letter=str(request.data.get("cover_letter", ""))[:4000])
    with profile.cv.open("rb") as source:
        item.cv.save(profile.cv.name.rsplit("/", 1)[-1], ContentFile(source.read()), save=False)
    item.save()
    return Response(status=201)
