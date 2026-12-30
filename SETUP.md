# AeroMarine: ads, cookie settings and admin security

## Files
`backend/api/` goes into your app folder (the one with models.py). `frontend/src/` goes into your `src/`.

Replaces: models.py (one import added at the bottom), views.py, portal.py, urls.py, serializers.py (unchanged, for completeness),
App.jsx, services/api.js, pages/Home.jsx, pages/JobDetail.jsx, pages/Login.jsx, components/AdminLayout.jsx.
New: models_ops.py, audit.py, security.py, ops.py, tests.py (do not overwrite an existing tests.py; rename this one test_ops.py),
CookieBanner.jsx, AdSlot.jsx, DataTable.jsx, consent.js, extras.css, and the pages Ads, Reports, Security, Users, AuditLogs.

**Login.jsx was written without seeing yours.** Copy your styling into it. If AuthContext does more than read
`fj_token` and `fj_role` from localStorage, or your register page logs people in directly, adjust those.

## settings.py
```python
MIDDLEWARE += ["api.audit.AuditMiddleware"]      # use your app's name; after AuthenticationMiddleware

REST_FRAMEWORK = {
    # keep your existing keys; replace the authentication classes
    "DEFAULT_AUTHENTICATION_CLASSES": ["api.security.ExpiringTokenAuthentication"],
}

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
DEFAULT_FROM_EMAIL = "AeroMarine <no-reply@yourdomain>"
```

## Before you deploy
1. Every admin needs an email address, or they cannot log in.
2. `pip install pillow && python manage.py makemigrations && python manage.py migrate`
3. Sign everyone out so old tokens do not skip 2FA:
   `python manage.py shell -c "from rest_framework.authtoken.models import Token; Token.objects.all().delete()"`
4. Django's own `/admin/` site does **not** use the code or the lockout. Disable it or restrict it by IP.
   Also check for any other route that hands out tokens (such as `obtain_auth_token`) and remove it.
5. Serve only `/media/ads/` publicly. CVs live under `/media/applications/` and must never be served directly.
   In development, add the ads folder to urls and proxy `/media` in vite.config.js next to `/api`.
6. Throttles and lockout: use a shared cache (Redis) if you run more than one worker process.
   Set REST_FRAMEWORK["NUM_PROXIES"] to match your proxy.

## Footer link for cookie settings (SiteLayout.jsx)
```jsx
import { openCookieSettings } from '../services/consent'
<button className="btn-link" onClick={openCookieSettings}>Cookie settings</button>
```

## AdSense (optional)
Put `VITE_ADSENSE_CLIENT=ca-pub-xxxx` in the frontend .env and create an ad of type "Google AdSense unit".
It loads only after the visitor accepts advertising cookies. Check Google's current consent requirements,
especially for visitors from the EEA and UK, where a certified consent tool is required.

## Cookies and analytics
The analytics choice is saved, but no analytics tool is included. Before loading one, check
`readConsent()?.analytics`. Add a privacy policy page too.

## Limits
- Audit logs cover create, edit and delete on your app's models and users, logins, lockouts, CV downloads and report
  exports. They do not cover page views, `queryset.update()` calls or many-to-many changes (e.g. a job's required licences).
- Ad views and clicks are simple counters, throttled but not fraud-proof. Don't bill per click from them alone.
- Anyone who knows an email can lock that account for 30 minutes by guessing three times. A superuser can unlock it;
  if the only superuser is locked: `LoginGuard.objects.all().delete()` in the Django shell.
