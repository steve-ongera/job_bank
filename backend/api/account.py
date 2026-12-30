"""Account settings, password change and reset, notifications."""
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import permissions
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response

from . import audit
from .models_comms import Notification
from .models_inbox import send
from .models_recruit import Visibility
from .views import LoginThrottle

User = get_user_model()


def bad(message):
    return Response({"detail": message}, status=400)


def password_problem(password, user):
    try:
        validate_password(password, user)
    except ValidationError as error:
        return " ".join(error.messages)


@api_view(["GET", "PATCH"])
@permission_classes([permissions.IsAuthenticated])
def account(request):
    user, seeker = request.user, getattr(request.user, "seeker_profile", None)
    if request.method == "PATCH":
        for key in ("first_name", "last_name"):
            if key in request.data:
                setattr(user, key, str(request.data[key]).strip()[:150])
        user.save(update_fields=["first_name", "last_name"])
        if seeker and "open_to_work" in request.data:
            seeker.open_to_work = bool(request.data["open_to_work"])
            seeker.save()
        if seeker and "searchable" in request.data:
            Visibility.objects.update_or_create(profile=seeker, defaults={"searchable": request.data["searchable"] is True})
    return Response({"first_name": user.first_name, "last_name": user.last_name, "email": user.email,
                     "open_to_work": seeker.open_to_work if seeker else None,
                     "searchable": Visibility.objects.filter(profile=seeker, searchable=True).exists() if seeker else None})


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
@throttle_classes([LoginThrottle])
def change_password(request):
    user = request.user
    if not user.check_password(str(request.data.get("current", ""))):
        return bad("Your current password is wrong.")
    new = str(request.data.get("new", ""))
    problem = password_problem(new, user)
    if problem:
        return bad(problem)
    user.set_password(new)
    user.save()
    Token.objects.filter(user=user).delete()      # signs out every other device
    audit.log("password_changed", request=request, target=user)
    return Response({"token": Token.objects.create(user=user).key})


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([LoginThrottle])
def forgot_password(request):
    email = str(request.data.get("email", "")).strip()
    base = getattr(settings, "FRONTEND_URL", "http://localhost:5173")   # never taken from the request
    for user in User.objects.filter(email__iexact=email, is_active=True):
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        link = f"{base}/reset-password?uid={uid}&token={default_token_generator.make_token(user)}"
        send("reset", user.email, "Reset your AeroMarine password", "Open this link to choose a new password:\n{link}", link=link)
    return Response({"detail": "If that email has an account, we have sent a reset link."})


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([LoginThrottle])
def reset_password(request):
    try:
        user = User.objects.get(pk=urlsafe_base64_decode(str(request.data.get("uid", ""))).decode(), is_active=True)
    except (ValueError, User.DoesNotExist):
        user = None
    if not user or not default_token_generator.check_token(user, str(request.data.get("token", ""))):
        return bad("This link is invalid or has expired.")
    new = str(request.data.get("password", ""))
    problem = password_problem(new, user)
    if problem:
        return bad(problem)
    user.set_password(new)
    user.save()
    Token.objects.filter(user=user).delete()
    return Response({"detail": "Password changed. You can now sign in."})


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
@throttle_classes([LoginThrottle])
def close_account(request):
    """Job seekers only. Deactivates the login; records are kept."""
    user = request.user
    if not hasattr(user, "seeker_profile") or user.is_staff:
        return bad("Ask an administrator to close this account.")
    if not user.check_password(str(request.data.get("password", ""))):
        return bad("Wrong password.")
    user.is_active = False
    user.save(update_fields=["is_active"])
    Token.objects.filter(user=user).delete()
    return Response(status=204)


@api_view(["GET", "POST"])
@permission_classes([permissions.IsAuthenticated])
def notifications(request):
    mine = Notification.objects.filter(user=request.user)
    if request.method == "POST":
        mine.update(is_read=True)
    return Response(list(mine.values("id", "title", "is_read", "created_at")[:50]))
