# backend/api/sitemap.py
from xml.sax.saxutils import escape

from django.apps import apps
from django.conf import settings
from django.http import HttpResponse

# Public pages that do not come from the database
STATIC_PATHS = ["/", "/companies", "/career-advice", "/about", "/contact"]

# (model name in the api app, URL prefix, filter for records the public may see)
# A section stays OUT of the sitemap while its filter is None, so drafts and
# unapproved records are never listed by mistake. Match the fields in models.py,
# e.g. {"status": "approved"} or {"is_published": True}. Use {} to list everything.
SECTIONS = [
    ("Job", "/jobs/", None),
    ("Company", "/companies/", None),
    ("Article", "/career-advice/", None),
]


def url_entry(loc, lastmod=None):
    date = f"<lastmod>{lastmod:%Y-%m-%d}</lastmod>" if lastmod else ""
    return f"  <url><loc>{escape(loc)}</loc>{date}</url>"


def sitemap_xml(request):
    site = getattr(settings, "SITE_URL", "http://localhost:5173").rstrip("/")
    entries = [url_entry(site + path) for path in STATIC_PATHS]

    for model_name, prefix, filters in SECTIONS:
        if filters is None:
            continue
        model = apps.get_model("api", model_name)
        for obj in model.objects.filter(**filters).order_by("pk").iterator():
            entries.append(url_entry(f"{site}{prefix}{obj.slug}", getattr(obj, "updated_at", None)))

    xml = "\n".join([
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        *entries,
        "</urlset>",
    ])
    return HttpResponse(xml, content_type="application/xml")