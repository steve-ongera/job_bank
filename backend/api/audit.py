"""Audit trail: model changes come from signals, login and download events are logged explicitly."""
from contextvars import ContextVar

from django.apps import apps
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models.signals import post_delete, post_save, pre_save

from .models_ops import AdDailyStat, AuditLog, LoginChallenge, LoginGuard

_request = ContextVar("audit_request", default=None)

SKIP = (AuditLog, AdDailyStat, LoginChallenge, LoginGuard)
HIDDEN = {"password"}                     # logged as changed, value never stored
IGNORED = {"updated_at", "last_login"}    # noise


def client_ip(request):
    # X-Forwarded-For can be forged, so only trust the entries your own proxies added.
    proxies = getattr(settings, "TRUSTED_PROXY_COUNT", 0)
    forwarded = [p.strip() for p in request.META.get("HTTP_X_FORWARDED_FOR", "").split(",") if p.strip()]
    if proxies and len(forwarded) >= proxies:
        return forwarded[-proxies]
    return request.META.get("REMOTE_ADDR") or None


def log(action, *, request=None, actor=None, target=None, label="", changes=None):
    request = request or _request.get()
    request = getattr(request, "_request", request)   # unwrap DRF's Request
    if actor is None and request is not None:
        actor = getattr(request, "user", None)
    if actor is not None and not actor.is_authenticated:
        actor = None
    AuditLog.objects.create(
        action=action,
        actor=actor,
        actor_label=(actor.get_username() if actor else "")[:254],
        target_type=target._meta.model_name if target is not None else "",
        target_id=str(target.pk) if target is not None else "",
        target_label=(label or (str(target) if target is not None else ""))[:254],
        changes=changes or {},
        ip=client_ip(request) if request else None,
        user_agent=request.META.get("HTTP_USER_AGENT", "")[:254] if request else "",
        path=request.path[:254] if request else "",
    )


class AuditMiddleware:
    """Makes the current request visible to the signal handlers."""
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        token = _request.set(request)
        try:
            return self.get_response(request)
        finally:
            _request.reset(token)


def _audited(sender):
    ours = sender._meta.app_config is apps.get_containing_app_config(__name__)
    return (ours or sender is get_user_model()) and sender not in SKIP


def _values(instance):
    return {f.attname: str(f.value_from_object(instance)) for f in instance._meta.concrete_fields}


def _before(sender, instance, raw=False, **kwargs):
    if raw or not _audited(sender):
        return
    old = sender._default_manager.filter(pk=instance.pk).first() if instance.pk else None
    instance._audit_old = _values(old) if old else None


def _after(sender, instance, created, raw=False, **kwargs):
    if raw or not _audited(sender):
        return
    new, old = _values(instance), getattr(instance, "_audit_old", None) or {}
    changes = {k: ["***", "***"] if k in HIDDEN else [old.get(k), v]
               for k, v in new.items() if k not in IGNORED and old.get(k) != v}
    if created:
        changes = {k: "***" if k in HIDDEN else v[1] for k, v in changes.items()}
    if changes:
        log("create" if created else "update", target=instance, changes=changes)


def _deleted(sender, instance, **kwargs):
    if _audited(sender):
        log("delete", target=instance)


pre_save.connect(_before, dispatch_uid="audit_before")
post_save.connect(_after, dispatch_uid="audit_after")
post_delete.connect(_deleted, dispatch_uid="audit_deleted")
