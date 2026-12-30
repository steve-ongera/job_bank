from django.core.validators import FileExtensionValidator
from django.db import models

from .models import SeekerProfile, Timestamped, validate_file_size


class SeekerDocument(Timestamped):
    profile = models.ForeignKey(SeekerProfile, on_delete=models.CASCADE, related_name="documents")
    title = models.CharField(max_length=120)
    file = models.FileField(upload_to="profiles/documents/", validators=[
        FileExtensionValidator(["pdf", "doc", "docx", "jpg", "jpeg", "png"]), validate_file_size])
