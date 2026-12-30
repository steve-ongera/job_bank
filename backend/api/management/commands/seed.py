"""Wipe FlyJobs data and load ~6 months of realistic (fictional) records into every model.

    python manage.py seed_data --yes

Superuser accounts are kept. Every other user is deleted.
"""
import io
import random
from datetime import date, timedelta

from django.apps import apps
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError
from django.core.management.color import no_style
from django.db import connection, transaction
from django.test.utils import override_settings
from django.utils import timezone
from PIL import Image, ImageDraw

APP = "api"
DAYS = 183

# sector, field, title, min years, education, salary min, salary max, licence code
ROLES = {
    "air": [
        ("Flight operations", "First Officer - Dash 8", 3, "diploma", 280000, 420000, "CPL"),
        ("Flight operations", "Captain - Cessna Caravan", 8, "diploma", 450000, 700000, "ATPL"),
        ("Cabin services", "Cabin Crew", 1, "certificate", 60000, 95000, "CCA"),
        ("Engineering", "B1 Licensed Aircraft Engineer", 5, "diploma", 250000, 420000, "B1"),
        ("Engineering", "Avionics Technician", 3, "diploma", 130000, 220000, "B2"),
        ("Flight operations", "Flight Dispatcher", 3, "diploma", 120000, 200000, "FOO"),
        ("Ground operations", "Ramp Agent", 1, "certificate", 40000, 65000, "DG"),
        ("Commercial", "Reservations Officer", 1, "certificate", 45000, 80000, "IATA"),
    ],
    "sea": [
        ("Deck operations", "Tug Master", 8, "diploma", 350000, 550000, "COC-M"),
        ("Marine engineering", "Second Engineer", 5, "diploma", 250000, 400000, "III/2"),
        ("Deck operations", "Deck Officer", 3, "diploma", 150000, 260000, "II/1"),
        ("Deck operations", "Able Seaman", 1, "certificate", 45000, 75000, "STCW"),
        ("Logistics", "Ship Agency Executive", 3, "diploma", 100000, 170000, None),
        ("Logistics", "Port Operations Supervisor", 5, "degree", 220000, 350000, None),
        ("Marine engineering", "Marine Electrician", 3, "diploma", 110000, 190000, "STCW"),
        ("Logistics", "Customs Declarant", 3, "certificate", 80000, 140000, None),
    ],
}

LICENCES = [  # code, name, sector, authority
    ("ATPL", "Airline Transport Pilot Licence", "aviation", "KCAA"),
    ("CPL", "Commercial Pilot Licence", "aviation", "KCAA"),
    ("B1", "Aircraft Maintenance Licence B1", "aviation", "KCAA"),
    ("B2", "Aircraft Maintenance Licence B2", "aviation", "KCAA"),
    ("CCA", "Cabin Crew Attestation", "aviation", "KCAA"),
    ("FOO", "Flight Operations Officer Licence", "aviation", "KCAA"),
    ("DG", "Dangerous Goods Certificate", "aviation", "IATA"),
    ("IATA", "IATA Ticketing Certificate", "aviation", "IATA"),
    ("COC-M", "Certificate of Competency: Master", "marine", "Kenya Maritime Authority"),
    ("III/2", "STCW III/2 Second Engineer", "marine", "Kenya Maritime Authority"),
    ("II/1", "STCW II/1 Officer of the Watch", "marine", "Kenya Maritime Authority"),
    ("STCW", "STCW Basic Safety Training", "marine", "Kenya Maritime Authority"),
]

COMPANIES = [  # name, sector key, city
    ("Savanna Wings", "air", "Nairobi"), ("Coral Coast Airlines", "air", "Mombasa"),
    ("Rift Aviation", "air", "Eldoret"), ("Lakeside Air", "air", "Kisumu"),
    ("Highland Aero Services", "air", "Nanyuki"), ("Mara Skylink", "air", "Nairobi"),
    ("Jambo Cargo Airlines", "air", "Nairobi"), ("Swara Flight Academy", "air", "Malindi"),
    ("Bahari Marine Services", "sea", "Mombasa"), ("Coastline Shipping", "sea", "Mombasa"),
    ("Lamu Gateway Terminals", "sea", "Lamu"), ("Victoria Ferries", "sea", "Kisumu"),
    ("Kilindini Offshore", "sea", "Mombasa"), ("Nyali Boatyard", "sea", "Mombasa"),
]
SECTOR = {"air": "aviation", "sea": "marine"}

FIRST = ["Amina", "Brian", "Cynthia", "Dennis", "Esther", "Farah", "Grace", "Hassan", "Irene", "James",
         "Kevin", "Lilian", "Mercy", "Nelson", "Otieno", "Purity", "Rashid", "Sharon", "Titus", "Wanjiru"]
LAST = ["Mwangi", "Odhiambo", "Kiptoo", "Mutua", "Achieng", "Omar", "Njoroge", "Wekesa", "Chebet", "Kamau"]

ARTICLES = ["How to write a pilot CV", "Getting your seafarer documents in order",
            "Preparing for a cabin crew interview", "Understanding KCAA licence renewal",
            "STCW courses: where to start", "Working rotations offshore",
            "What recruiters check first", "From ramp agent to load controller"]


def pdf_bytes(text):
    """A small but valid one-page PDF."""
    stream = f"BT /F1 14 Tf 60 760 Td ({text}) Tj ET".encode()
    objects = [b"<</Type/Catalog/Pages 2 0 R>>", b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
               b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R"
               b"/Resources<</Font<</F1 5 0 R>>>>>>",
               b"<</Length %d>>stream\n%s\nendstream" % (len(stream), stream),
               b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"]
    out, offsets = bytearray(b"%PDF-1.4\n"), []
    for i, body in enumerate(objects, 1):
        offsets.append(len(out))
        out += b"%d 0 obj%s\nendobj\n" % (i, body)
    xref = len(out)
    out += b"xref\n0 6\n0000000000 65535 f \n" + b"".join(b"%010d 00000 n \n" % o for o in offsets)
    out += b"trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % xref
    return bytes(out)


def stored(path, content):
    """Reuse the file on re-runs instead of piling up copies."""
    if default_storage.exists(path):
        return path
    return default_storage.save(path, ContentFile(content))


def png(path, size, text, colour):
    image = Image.new("RGB", size, colour)
    ImageDraw.Draw(image).text((10, size[1] // 2 - 5), text, fill="white")
    buffer = io.BytesIO()
    image.save(buffer, "PNG")
    return stored(path, buffer.getvalue())


class Command(BaseCommand):
    help = "Delete FlyJobs data and load six months of sample records"

    def add_arguments(self, parser):
        parser.add_argument("--yes", action="store_true", help="Confirm that existing data will be deleted")
        parser.add_argument("--password", default="password123", help="Password for all demo accounts")
        parser.add_argument("--allow-production", action="store_true", help="Run even when DEBUG is False")

    def handle(self, *args, **options):
        if not options["yes"]:
            raise CommandError("This deletes your data. Back it up, then run again with --yes.")
        if not settings.DEBUG and not options["allow_production"]:
            raise CommandError("DEBUG is False. Add --allow-production only if you really mean it.")
        # no real emails go out while seeding
        with override_settings(EMAIL_BACKEND="django.core.mail.backends.dummy.EmailBackend"):
            with transaction.atomic():
                self.wipe()
                self.seed(options["password"])
        self.stdout.write("\nRows per model:")
        for model in apps.get_app_config(APP).get_models():
            self.stdout.write(f"  {model.__name__:22} {model._base_manager.count()}")
        self.stdout.write(self.style.SUCCESS(f"Done. Demo password: {options['password']}"))

    # ------------------------------------------------------------------ helpers
    def wipe(self):
        User = get_user_model()
        tables = [m._meta.db_table for m in apps.get_app_config(APP).get_models(include_auto_created=True)
                  if m is not User and m._meta.auto_created is not User]
        # plain SQL: skips signals, PROTECT rules and the audit log's delete() block
        sql = connection.ops.sql_flush(no_style(), tables, reset_sequences=True, allow_cascade=False) \
            if connection.vendor != "postgresql" else \
            connection.ops.sql_flush(no_style(), tables, reset_sequences=True, allow_cascade=True)
        connection.ops.execute_sql_flush(sql)
        User.objects.filter(is_superuser=False).delete()

    def make(self, model_name, at=None, /, **fields):
        model = apps.get_model(APP, model_name)
        obj = model._default_manager.create(**fields)
        if at:
            stamps = {f.name: at for f in model._meta.fields if f.name in ("created_at", "updated_at")}
            model._base_manager.filter(pk=obj.pk).update(**stamps)
            for key, value in stamps.items():
                setattr(obj, key, value)
        return obj

    def between(self, start, end):
        return start + (end - start) * random.random()

    def user(self, email, first, last, joined, password, **extra):
        User = get_user_model()
        fields = {User.USERNAME_FIELD: email, "email": email, "first_name": first, "last_name": last,
                  "password": password, "date_joined": joined, **extra}
        return User.objects.create(**fields)

    # ------------------------------------------------------------------ data
    def seed(self, raw_password):
        random.seed(2026)
        now, today = timezone.now(), timezone.localdate()
        start = now - timedelta(days=DAYS)
        password = make_password(raw_password)
        ago = lambda d: today - timedelta(days=d)
        model = lambda name: apps.get_model(APP, name)

        admin = self.user("admin@flyjobs.example", "Site", "Admin", start, password, is_staff=True)

        licences = {code: self.make("Licence", start, name=name, sector=sector, issuing_authority=body,
                                    description=f"{name}, issued under {body} rules.")
                    for code, name, sector, body in LICENCES}

        # companies and employers
        companies, employers = [], {}
        colours = ["#0b4f8a", "#0f766e", "#b45309", "#7c2d92", "#9f1239"]
        for i, (name, key, city) in enumerate(COMPANIES):
            slug = name.lower().replace(" ", "")
            company = self.make(
                "Company", start, name=name, sector=SECTOR[key], city=city, is_verified=i % 5 != 4,
                about=f"{name} is a {SECTOR[key]} employer based in {city}.",
                website=f"https://{slug}.example", email=f"careers@{slug}.example",
                phone=f"+254 700 000 {100 + i}", address=f"{city} Office Park", founded_year=1998 + i,
                logo=png(f"company_logos/{slug}.png", (200, 200), name, colours[i % 5]))
            companies.append((company, key))
            boss = self.user(f"hr@{slug}.example", random.choice(FIRST), random.choice(LAST), start, password)
            self.make("EmployerProfile", start, user=boss, company=company, position="HR Manager",
                      phone=company.phone, is_approved=i != len(COMPANIES) - 1)
            employers[company.pk] = boss

        recruiters = []
        for i, (first, last) in enumerate([("Faith", "Nduta"), ("Kelvin", "Barasa"), ("Zainab", "Ali")]):
            person = self.user(f"recruiter{i + 1}@flyjobs.example", first, last, start, password)
            recruiters.append(self.make("HrProfile", start, user=person, phone=f"+254 711 000 {200 + i}"))

        # jobs: about four a week for six months
        jobs = []
        for i in range(104):
            company, key = companies[i % len(companies)]
            field, title, years, education, low, high, code = random.choice(ROLES[key])
            posted = start + timedelta(days=i * DAYS / 104, hours=random.randint(0, 10))
            posted = min(posted, now - timedelta(hours=2))
            deadline = timezone.localtime(posted).date() + timedelta(days=random.randint(21, 45))
            level = "entry" if years <= 1 else "mid" if years <= 3 else "senior" if years <= 5 else "command"
            job = self.make(
                "Job", posted, title=title, company=company, sector=SECTOR[key], field=field,
                location=company.city, experience_level=level, min_experience_years=years,
                education_level=education, salary_min=low, salary_max=high, deadline=deadline,
                job_type=random.choice(["Full time"] * 6 + ["Contract", "Rotation"]),
                vacancies=random.choice([1, 1, 1, 2, 3]), featured=i % 9 == 0,
                is_active=deadline >= today, views=random.randint(40, 900),
                description=f"{company.name} is hiring a {title} in {company.city}.",
                responsibilities="Follow safety procedures\nKeep accurate records\nWork closely with the team",
                requirements=f"At least {years} year(s) of experience\nGood communication skills",
                benefits="Medical cover\nPaid annual leave\nPension scheme")
            if code:
                job.required_licences.add(licences[code])
            recruiter = None
            if i % 5 < 2:
                recruiter = random.choice(recruiters)
                self.make("JobAssignment", posted, job=job, recruiter=recruiter)
            jobs.append((job, posted, key, code, recruiter))

        # job seekers
        seekers = []
        names = random.sample([(f, l) for f in FIRST for l in LAST], 120)
        for i, (first, last) in enumerate(names):
            key = "air" if i % 2 == 0 else "sea"
            joined = self.between(start, now - timedelta(days=3)) if i > 30 else start + timedelta(days=i % 10)
            email = f"{first}.{last}@mail.example".lower()
            person = self.user(email, first, last, joined, password)
            years = random.randint(1, 12)
            cv = stored(f"profiles/cv/{first}-{last}.pdf".lower(), pdf_bytes(f"CV: {first} {last}"))
            city = random.choice(["Nairobi", "Mombasa", "Kisumu", "Eldoret", "Malindi"])
            phone = f"+254 722 {i:06d}"
            profile = self.make(
                "SeekerProfile", joined, user=person, sector=SECTOR[key], city=city, phone=phone,
                headline=f"{SECTOR[key].title()} professional, {years} years", experience_years=years,
                summary="Safety-minded and ready to work a flexible roster.", nationality="Kenyan",
                education_level="diploma", cv=cv, open_to_work=random.random() < 0.85)
            self.make("Visibility", joined, profile=profile, searchable=random.random() < 0.7)
            self.make("Education", joined, profile=profile, level="diploma",
                      institution="Technical University of Mombasa" if key == "sea" else "East African School of Aviation",
                      qualification="Diploma in Marine Studies" if key == "sea" else "Diploma in Aviation Operations",
                      start_date=ago(365 * (years + 3)), end_date=ago(365 * (years + 1)))
            self.make("Experience", joined, profile=profile, employer=random.choice(
                [c.name for c, k in companies if k == key]), role=random.choice(ROLES[key])[1],
                      start_date=ago(365 * years), duties="Daily operations and safety checks.")
            held = {random.choice([c for c, _, s, _ in LICENCES if s == SECTOR[key]]) for _ in range(2)}
            for code in sorted(held):
                self.make("SeekerLicence", joined, profile=profile, licence=licences[code],
                          number=f"KE-{code}-{1000 + i}", issued_on=ago(random.randint(300, 1500)),
                          expires_on=today + timedelta(days=random.randint(-60, 900)))
            seekers.append((person, profile, key, joined, cv))

        # applications and everything that follows from them
        steps = [("reviewing", 2), ("shortlisted", 6), ("interview", 11), ("offered", 19), ("hired", 26)]
        notes, audits = [], []
        for job, posted, key, code, recruiter in jobs:
            closes = min(now, posted + timedelta(days=21))
            pool = [s for s in seekers if s[2] == key and s[3] < closes]
            boss = employers[job.company_id]
            audits.append((posted, boss, "create", "Job", job.pk, str(job)))
            for person, profile, _, joined, cv in random.sample(pool, min(len(pool), random.randint(3, 9))):
                applied = self.between(max(posted, joined), closes)
                age = (now - applied).days
                reach = min(random.choices(range(6), [18, 24, 20, 16, 10, 12])[0],
                            sum(age >= d for _, d in steps))
                path = [("received", 0)] + steps[:reach]
                if reach < 4 and age > 14 and random.random() < 0.45:
                    path.append(("rejected", min(age, path[-1][1] + 4)))
                status = path[-1][0]
                app = self.make(
                    "Application", applied, job=job, applicant=person, email=person.email,
                    full_name=f"{person.first_name} {person.last_name}", phone=profile.phone,
                    experience_years=profile.experience_years, cv=cv, status=status,
                    cover_letter=f"I would like to be considered for the {job.title} role.",
                    admin_notes="Documents checked." if reach else "")
                owner = recruiter.user if recruiter else boss
                times = {}
                for state, day in path:
                    times[state] = at = min(now, applied + timedelta(days=day, minutes=5))
                    self.make("ApplicationStatusLog", at, application=app, status=state,
                              changed_by=None if state == "received" else owner)
                    if state != "received":
                        notes.append((at, person, f"Your application for {job} is now: {state.title()}"))
                        audits.append((at, owner, "status_change", "Application", app.pk, str(app)))
                notes.append((applied, owner, f"New application from {app.full_name} for {job}"))
                if recruiter and reach >= 2:
                    self.make("Shortlist", times["shortlisted"], application=app)
                if reach >= 1:
                    good = status != "rejected"
                    self.make("Assessment", times["reviewing"], application=app, author=owner, kind="screening",
                              score=random.randint(3, 5) if good else random.randint(1, 3),
                              recommendation="recommend" if good else "reject",
                              comments="Meets the requirements." if good else "Gaps in required experience.")
                if reach >= 3:
                    when = times["interview"] + timedelta(days=random.randint(2, 7))
                    self.make("Interview", times["interview"], application=app, scheduled_at=when,
                              mode=random.choice(["onsite", "phone", "video"]),
                              venue_or_link=f"{job.company.name}, {job.location}", notes="Bring original certificates.")
                    if when < now:
                        self.make("Assessment", when, application=app, author=owner, kind="interview",
                                  score=random.randint(3, 5), recommendation=random.choice(["recommend", "hold"]),
                                  comments="Clear answers and a good safety attitude.")
                    self.make("Message", times["interview"], sender=owner, recipient=person,
                              body=f"Hello {person.first_name}, please confirm your interview for {job.title}.")
                    self.make("Message", min(now, times["interview"] + timedelta(hours=3)), sender=person,
                              recipient=owner, body="Thank you, I confirm I will attend.")
                if reach >= 4:
                    answer = "accepted" if status == "hired" else random.choice(["sent", "sent", "declined", "withdrawn"])
                    self.make("JobOffer", times["offered"], application=app, status=answer,
                              salary=random.randint(job.salary_min, job.salary_max),
                              start_date=times["offered"].date() + timedelta(days=30),
                              message="We are pleased to offer you this position.")

        # seeker extras and tasks
        for person, profile, key, joined, _ in seekers:
            for job, posted, *_ in random.sample([j for j in jobs if j[2] == key], 2):
                self.make("SavedJob", self.between(max(joined, posted), now), user=person, job=job)
        for i, (person, profile, key, joined, _) in enumerate(seekers[::3]):
            self.make("JobAlert", joined, user=person, sector=SECTOR[key],
                      location=profile.city if i % 2 else "", keyword=random.choice(["", "engineer", "officer"]))
        staff = [admin] + [r.user for r in recruiters] + list(employers.values())
        titles = ["Review new applications", "Confirm interview slots", "Follow up on offer", "Verify licences"]
        for i in range(60):
            made = self.between(start, now)
            due = made.date() + timedelta(days=random.randint(2, 14))
            self.make("Task", made, user=random.choice(staff), title=random.choice(titles),
                      due_date=due, done=due < today and i % 6 != 0)

        # website content
        for i, title in enumerate(ARTICLES):
            self.make("Article", start + timedelta(days=i * 22), title=title,
                      body=f"{title}.\n\nPrepare your documents early, check expiry dates and tailor your CV.")
        for i in range(150):
            self.make("Subscriber", self.between(start, now), email=f"reader{i + 1}@mail.example",
                      sector=random.choice(["", "aviation", "marine"]), is_active=i % 12 != 0)
        for i in range(36):
            first, last = random.choice(FIRST), random.choice(LAST)
            sent = start + timedelta(days=i * 5, hours=4)
            self.make("ContactMessage", min(sent, now), name=f"{first} {last}", email=f"{first}{i}@mail.example".lower(),
                      subject=random.choice(["Posting a vacancy", "Login help", "Advertising rates"]),
                      message="Hello, please get back to me about this.", is_handled=i < 30)
        # only the template whose placeholders are known; others would replace your built-in emails
        self.make("EmailTemplate", start, key="job_alert", subject="A new job matches your alert",
                  body="Hello {name},\n\nNew vacancy: {job}")

        # ads with daily totals
        for i, (place, label) in enumerate(model("Ad").Placement.choices):
            adsense = place == "job_bottom"
            runs_from = ago(DAYS - i * 15)
            ad = self.make(
                "Ad", start + timedelta(days=i * 15), name=label, placement=place,
                advertiser="Google" if adsense else COMPANIES[i][0], kind="adsense" if adsense else "image",
                image="" if adsense else png(f"sponsored/banner-{i}.png", (728, 90), label, colours[i]),
                link_url="" if adsense else "https://advertiser.example", alt_text=label,
                adsense_slot="0000000000" if adsense else "", price=0 if adsense else 15000 + i * 5000,
                starts_on=runs_from, ends_on=today + timedelta(days=60), weight=i % 3 + 1)
            stats = []
            for offset in range((today - runs_from).days + 1):
                views = random.randint(80, 900)
                stats.append(model("AdDailyStat")(ad=ad, day=runs_from + timedelta(days=offset),
                                                  impressions=views, clicks=int(views * random.uniform(.005, .04))))
            model("AdDailyStat").objects.bulk_create(stats)

        year = today.year
        for name, theme, greeting, first_day, last_day in [
            ("Jamhuri Day", "jamhuri", "Happy Jamhuri Day", date(year, 12, 10), date(year, 12, 13)),
            ("Christmas", "christmas", "Merry Christmas", date(year, 12, 20), date(year, 12, 27)),
            ("New Year", "new-year", "Happy New Year", date(year, 12, 28), date(year + 1, 1, 5)),
            ("Eid al-Fitr", "eid", "Eid Mubarak", None, None),
        ]:
            self.make("Occasion", start, name=name, theme=theme, greeting=greeting,
                      start_date=first_day, end_date=last_day, is_active=first_day is not None,
                      left_image=png(f"occasions/{theme}-left.png", (120, 120), name, "#b91c1c"),
                      right_image=png(f"occasions/{theme}-right.png", (120, 120), name, "#15803d"))

        # security records
        for i in range(8):
            person = seekers[i][0]
            when = self.between(now - timedelta(days=30), now)
            self.make("LoginGuard", identifier=person.email, failures=random.randint(1, 3))
            self.make("LoginChallenge", user=person, identifier=person.email,
                      code_hash=make_password(f"{random.randint(0, 999999):06d}"),
                      sent_at=when, expires_at=when + timedelta(minutes=10), used=True)

        # replace what the signals and audit hooks wrote (dated today) with dated history
        for name in ("Notification", "AuditLog"):
            model(name)._base_manager.all()._raw_delete(connection.alias)
        for at, person, title in notes:
            self.make("Notification", at, user=person, title=title[:250], is_read=(now - at).days > 7)
        for at, actor, action, kind, pk, label in sorted(audits, key=lambda a: a[0]):
            self.make("AuditLog", at, actor=actor, actor_label=actor.email, action=action, target_type=kind,
                      target_id=str(pk), target_label=label[:254], ip="127.0.0.1", user_agent="seed", path="/seed")