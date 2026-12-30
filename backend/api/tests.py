import re
from datetime import timedelta

from django.contrib.auth.models import User
from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .models import Article, Company, EmployerProfile, Job
from .models_ops import Ad, AdDailyStat, AuditLog, LoginGuard

PASSWORD = "Str0ng-pass-123!"
GIF = b"GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;"


class Base(APITestCase):
    def setUp(self):
        cache.clear()
        self.admin = User.objects.create_superuser("boss@x.com", "boss@x.com", PASSWORD)

    def post(self, url, data=None, **kw):
        cache.clear()      # throttles are not what these tests check
        return self.client.post(url, data or {}, **kw)

    def password_step(self, username="boss@x.com", password=PASSWORD):
        return self.post("/api/auth/login/", {"username": username, "password": password})

    def code(self):
        return re.search(r"\b(\d{6})\b", mail.outbox[-1].body).group(1)

    def wrong_code(self):
        return f"{(int(self.code()) + 1) % 10**6:06d}"

    def sign_in(self, username="boss@x.com"):
        challenge = self.password_step(username).data["challenge"]
        token = self.post("/api/auth/verify/", {"challenge": challenge, "code": self.code()}).data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        return token


class LoginTests(Base):
    def test_password_alone_gives_no_token(self):
        r = self.password_step()
        self.assertTrue(r.data["otp_required"])
        self.assertNotIn("token", r.data)
        self.assertFalse(Token.objects.exists())

    def test_code_signs_in_once(self):
        challenge = self.password_step().data["challenge"]
        body = {"challenge": challenge, "code": self.code()}
        self.assertEqual(self.post("/api/auth/verify/", body).data["role"], "admin")
        self.assertEqual(self.post("/api/auth/verify/", body).status_code, 400)
        self.assertTrue(AuditLog.objects.filter(action="login").exists())

    def test_three_wrong_passwords_lock(self):
        codes = [self.password_step(password="nope").status_code for _ in range(3)]
        self.assertEqual(codes, [400, 400, 429])
        self.assertEqual(self.password_step().status_code, 429)
        LoginGuard.objects.update(locked_until=timezone.now() - timedelta(seconds=1))
        self.assertEqual(self.password_step().status_code, 200)

    def test_unknown_user_locks_the_same_way(self):
        codes = [self.password_step("ghost@x.com").status_code for _ in range(3)]
        self.assertEqual(codes, [400, 400, 429])

    def test_wrong_codes_count_across_new_logins(self):
        for expected in (400, 400, 429):
            challenge = self.password_step().data["challenge"]
            r = self.post("/api/auth/verify/", {"challenge": challenge, "code": self.wrong_code()})
            self.assertEqual(r.status_code, expected)

    def test_junk_challenge(self):
        self.assertEqual(self.post("/api/auth/verify/", {"challenge": "abc", "code": "1"}).status_code, 400)

    def test_resend_has_cooldown(self):
        challenge = self.password_step().data["challenge"]
        self.assertEqual(self.post("/api/auth/resend/", {"challenge": challenge}).status_code, 429)

    def test_token_expires(self):
        self.sign_in()
        Token.objects.update(created=timezone.now() - timedelta(hours=13))
        self.assertEqual(self.client.get("/api/admin/stats/").status_code, 401)


class AccountTests(Base):
    def employer(self):
        user = User.objects.create_user("hr@air.com", "hr@air.com", PASSWORD)
        company = Company.objects.create(name="Air Co")
        EmployerProfile.objects.create(user=user, company=company, is_approved=True)
        Job.objects.create(title="Pilot", company=company, sector="aviation", field="Flight",
                           location="Nairobi", description="d")
        return user

    def test_disable_ends_session_hides_jobs_and_blocks_login(self):
        user = self.employer()
        key = Token.objects.create(user=user).key
        self.sign_in()
        self.assertEqual(self.post(f"/api/admin/users/{user.id}/disable/").status_code, 200)
        self.assertFalse(Token.objects.filter(key=key).exists())
        self.client.credentials()
        self.assertEqual(self.client.get("/api/jobs/").data["count"], 0)
        self.assertEqual(self.password_step("hr@air.com").status_code, 400)

    def test_staff_cannot_manage_admins_and_nobody_disables_self(self):
        User.objects.create_user("staff@x.com", "staff@x.com", PASSWORD, is_staff=True)
        self.sign_in("staff@x.com")
        self.assertEqual(self.post(f"/api/admin/users/{self.admin.id}/disable/").status_code, 403)
        self.client.credentials()
        self.sign_in()
        self.assertEqual(self.post(f"/api/admin/users/{self.admin.id}/disable/").status_code, 400)

    def test_employer_cannot_reach_admin_pages(self):
        self.employer()
        self.sign_in("hr@air.com")
        for url in ("users", "audit", "security", "reports", "ads"):
            self.assertEqual(self.client.get(f"/api/admin/{url}/").status_code, 403, url)


class AuditTests(Base):
    def test_changes_are_recorded_with_actor(self):
        self.sign_in()
        r = self.post("/api/articles/", {"title": "Hello", "body": "b"})
        self.client.patch(f"/api/articles/{r.data['slug']}/", {"title": "Bye"})
        self.client.delete(f"/api/articles/{r.data['slug']}/")
        rows = AuditLog.objects.filter(target_type="article")
        self.assertEqual(sorted(x.action for x in rows), ["create", "delete", "update"])
        self.assertTrue(all(x.actor_id == self.admin.id for x in rows))
        self.assertEqual(rows.get(action="update").changes["title"], ["Hello", "Bye"])
        self.assertFalse(Article.objects.exists())

    def test_no_password_hash_and_entries_are_immutable(self):
        self.assertNotIn("pbkdf2", str(list(AuditLog.objects.values("changes"))))
        entry = AuditLog.objects.first()
        with self.assertRaises(ValueError):
            entry.save()
        with self.assertRaises(ValueError):
            entry.delete()

    def test_deleting_a_user_keeps_history(self):
        other = User.objects.create_user("t@x.com", "t@x.com", PASSWORD)
        AuditLog.objects.create(actor=other, actor_label="t@x.com", action="login")
        other.delete()
        self.assertTrue(AuditLog.objects.filter(actor_label="t@x.com", action="login").exists())


class AdAndReportTests(Base):
    def make_ad(self):
        self.sign_in()
        r = self.post("/api/admin/ads/", {"name": "=cmd", "placement": "home_top", "link_url": "https://a.co",
                                          "price": "5000", "image": SimpleUploadedFile("a.gif", GIF, "image/gif")},
                      format="multipart")
        self.assertEqual(r.status_code, 201, r.data)
        self.client.credentials()
        return r.data["id"]

    def test_serve_count_and_report(self):
        pk = self.make_ad()
        self.assertEqual(self.client.get("/api/sponsored/?placements=home_top").data["home_top"]["id"], pk)
        for path in ("view", "view", "click"):
            self.assertEqual(self.post(f"/api/sponsored/{pk}/{path}/").status_code, 204)
        stat = AdDailyStat.objects.get()
        self.assertEqual((stat.impressions, stat.clicks), (2, 1))
        self.sign_in()
        row = self.client.get("/api/admin/reports/").data["tables"]["ad_performance"][0]
        self.assertEqual(row["ctr_percent"], 50.0)
        csv_text = self.client.get("/api/admin/reports/?export=ad_performance").content.decode()
        self.assertIn("'=cmd", csv_text)
        self.assertEqual(self.client.get("/api/admin/ads/").data["results"][0]["impressions"], 2)
        self.assertEqual(self.client.get("/api/admin/reports/?from=2026-02-31").status_code, 200)
        self.assertEqual(self.client.get("/api/admin/security/").status_code, 200)

    def test_expired_ad_is_not_served(self):
        self.make_ad()
        Ad.objects.update(ends_on=timezone.localdate() - timedelta(days=1))
        self.assertEqual(self.client.get("/api/sponsored/?placements=home_top").data, {})
