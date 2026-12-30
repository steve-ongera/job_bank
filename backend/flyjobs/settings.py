# Development settings only: change SECRET_KEY, DEBUG and hosts before deploying.
from pathlib import Path
BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = "dev-only-change-me"
DEBUG = True
ALLOWED_HOSTS = ["localhost", "127.0.0.1"]


INSTALLED_APPS = ["django.contrib.admin", "django.contrib.auth", "django.contrib.contenttypes",
    "django.contrib.sessions", "django.contrib.messages", "django.contrib.staticfiles",
    "rest_framework", "rest_framework.authtoken", "api"]


MIDDLEWARE = ["django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware", "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware", "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "api.audit.AuditMiddleware"]


ROOT_URLCONF = "flyjobs.urls"


TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates", "APP_DIRS": True,
    "OPTIONS": {"context_processors": ["django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth", "django.contrib.messages.context_processors.messages"]}}]
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}}


TIME_ZONE = "Africa/Nairobi"
USE_TZ = True
STATIC_URL = "static/"


DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["api.security.ExpiringTokenAuthentication"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 8,
}
MEDIA_ROOT = BASE_DIR / "private_media"  # CVs: never serve this folder publicly


validators = ["MinimumLengthValidator", "CommonPasswordValidator", "NumericPasswordValidator"]

if DEBUG:
    validators.remove("CommonPasswordValidator")  # allow simple passwords in development only

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": f"django.contrib.auth.password_validation.{name}"} for name in validators
]

LOGIN_LOCK_MINUTES = 30
TOKEN_HOURS = 12
TRUSTED_PROXY_COUNT = 1      # 1 behind a single Nginx, 0 with no proxy

# development: codes print in the terminal
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
# production
# EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
# EMAIL_HOST, EMAIL_PORT = "smtp.yourprovider.com", 587
# EMAIL_HOST_USER, EMAIL_HOST_PASSWORD = os.environ["EMAIL_USER"], os.environ["EMAIL_PASSWORD"]
# EMAIL_USE_TLS = True
DEFAULT_FROM_EMAIL = "FlyJobs <no-reply@yourdomain>"

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "private_media"  # holds CVs: urls.py serves only sponsored/ and company_logos/

SITE_URL = "http://localhost:5173"  # change to https://your-domain when live

FRONTEND_URL = "http://localhost:5173"