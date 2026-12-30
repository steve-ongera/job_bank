"""Account lockout, emailed 2FA codes and expiring tokens."""
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import AuthenticationFailed

from . import audit
from .models_ops import LoginChallenge, LoginGuard

MAX_FAILURES = 3
CODE_MINUTES = 10
RESEND_SECONDS = 60
MAX_SENDS = 3


def lock_minutes():
    return getattr(settings, "LOGIN_LOCK_MINUTES", 30)


def normalise(username):
    return str(username or "").strip().lower()[:254]


def is_locked(identifier):
    guard = LoginGuard.objects.filter(identifier=identifier).first()
    return bool(guard and guard.is_locked)


def record_failure(identifier, request, action):
    """Count a wrong password or code. Returns True if the account is now locked."""
    with transaction.atomic():
        guard, _ = LoginGuard.objects.select_for_update().get_or_create(identifier=identifier)
        if guard.locked_until and not guard.is_locked:      # an old lock ran out: start again
            guard.failures, guard.locked_until = 0, None
        guard.failures += 1
        locked = guard.failures >= MAX_FAILURES
        if locked:
            guard.locked_until = timezone.now() + timedelta(minutes=lock_minutes())
        guard.save()
    audit.log(action, request=request, label=identifier)
    if locked:
        LoginChallenge.objects.filter(identifier=identifier).update(used=True)
        audit.log("account_locked", request=request, label=identifier)
    return locked


def clear_failures(identifier):
    LoginGuard.objects.filter(identifier=identifier).delete()


def _email_code(user, code):
    send_mail("Your FlyJobs login code",
              f"Your login code is {code}. It expires in {CODE_MINUTES} minutes.\n\n"
              "If you did not try to log in, change your password.",
              settings.DEFAULT_FROM_EMAIL, [user.email])


def start_challenge(user, identifier):
    code = f"{secrets.randbelow(10**6):06d}"
    now = timezone.now()
    LoginChallenge.objects.filter(user=user, used=False).update(used=True)   # one live code per user
    challenge = LoginChallenge.objects.create(user=user, identifier=identifier, code_hash=make_password(code),
                                              sent_at=now, expires_at=now + timedelta(minutes=CODE_MINUTES))
    _email_code(user, code)
    return challenge


def resend(challenge):
    """Sends a fresh code. Returns an error message, or None."""
    now = timezone.now()
    if challenge.sends >= MAX_SENDS:
        return "Too many codes requested. Please log in again."
    if (now - challenge.sent_at).total_seconds() < RESEND_SECONDS:
        return "Please wait a minute before asking for another code."
    code = f"{secrets.randbelow(10**6):06d}"
    challenge.code_hash, challenge.sent_at, challenge.sends = make_password(code), now, challenge.sends + 1
    challenge.expires_at = now + timedelta(minutes=CODE_MINUTES)
    challenge.save()
    _email_code(challenge.user, code)
    return None


def code_matches(challenge, code):
    return check_password(str(code or "").strip(), challenge.code_hash)


def revoke(user):
    Token.objects.filter(user=user).delete()
    LoginChallenge.objects.filter(user=user).update(used=True)


class ExpiringTokenAuthentication(TokenAuthentication):
    def authenticate_credentials(self, key):
        user, token = super().authenticate_credentials(key)   # also rejects disabled users
        if token.created < timezone.now() - timedelta(hours=getattr(settings, "TOKEN_HOURS", 12)):
            token.delete()
            raise AuthenticationFailed("Your session has expired. Please log in again.")
        return user, token
