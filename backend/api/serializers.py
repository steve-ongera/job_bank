from rest_framework import serializers
from .models import Company, Job, Article, Application, Subscriber, ContactMessage

class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model, fields, read_only_fields = Company, "__all__", ["slug"]

class JobSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)
    company_slug = serializers.CharField(source="company.slug", read_only=True)
    class Meta:
        model, fields, read_only_fields = Job, "__all__", ["slug"]

class ArticleSerializer(serializers.ModelSerializer):
    class Meta:
        model, fields, read_only_fields = Article, "__all__", ["slug"]

class ApplicationSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source="job.__str__", read_only=True)

    class Meta:
        model = Application
        exclude = ["applicant"]
        extra_kwargs = {"cv": {"write_only": True}}

    def validate_job(self, job):
        if not self.instance and not job.is_open:
            raise serializers.ValidationError("This job is closed.")
        return job

    def validate(self, data):
        if not self.context["request"].user.is_staff:
            data.pop("status", None)
            data.pop("admin_notes", None)
        return data

class SubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model, fields = Subscriber, ["id", "email", "created_at"]

class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model, fields = ContactMessage, "__all__"
