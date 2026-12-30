from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from api.models import Article, Company, Job

# field: (label, common duties, common requirements)
FIELDS = {
    "flight": ("Flight operations", "Follow standard operating procedures;Complete operational records accurately;Report safety occurrences promptly", "Good command of English;Ability to work a flexible roster"),
    "cabin": ("Cabin services", "Deliver safety briefings and checks;Look after passengers courteously;Respond to onboard emergencies", "Ability to swim;Fluency in English and Kiswahili"),
    "aero": ("Engineering", "Work to approved maintenance data;Record all work accurately;Keep tools and the hangar safe", "Knowledge of airworthiness rules;Experience with technical manuals"),
    "ground": ("Ground operations", "Follow safety and security procedures;Coordinate with flight and ramp teams;Resolve customer issues promptly", "Good customer service skills;Willingness to work shifts"),
    "deck": ("Deck operations", "Follow the safety management system;Take part in drills;Keep equipment and records in order", "Valid seafarer medical;STCW basic safety training"),
    "engine": ("Marine engineering", "Carry out planned maintenance;Diagnose and repair faults;Record work and spares used", "Strong troubleshooting skills;Ability to follow permit-to-work procedures"),
    "logistics": ("Logistics", "Coordinate with clients and port agencies;Keep shipment records complete;Report delays early", "Knowledge of port procedures;Good computer skills"),
    "business": ("Commercial and administration", "Prepare regular reports;Support internal teams;Keep client records up to date", "Strong communication skills;High attention to detail"),
}

# level: (min years, education, min salary, max salary)
LEVELS = {
    "entry": (1, "certificate", 40000, 80000),
    "mid": (3, "diploma", 120000, 220000),
    "senior": (5, "diploma", 250000, 420000),
    "command": (8, "diploma", 450000, 700000),
}

# name, sector, city, what they do, jobs as (title, field, level, main duty, key requirement)
COMPANIES = [
    # Companies with several openings
    ("Savanna Wings", "aviation", "Nairobi", "flies scheduled and safari charter services", [
        ("First Officer - Dash 8", "flight", "mid", "Operate regional sectors with the Captain", "KCAA CPL or ATPL with instrument rating"),
        ("Cabin Crew", "cabin", "entry", "Serve passengers on regional flights", "Cabin crew training certificate"),
        ("B1 Licensed Aircraft Engineer", "aero", "senior", "Certify line and base maintenance", "Valid KCAA B1 licence"),
        ("Flight Dispatcher", "flight", "mid", "Prepare flight plans and brief crews", "Flight dispatcher licence"),
        ("Customer Service Agent", "ground", "entry", "Handle check-in and boarding", "Certificate in airline operations")]),
    ("Bahari Marine Services", "marine", "Mombasa", "provides harbour craft and crewing services", [
        ("Tug Master", "deck", "command", "Command tugs during berthing operations", "Certificate of competency as Master"),
        ("Second Engineer", "engine", "senior", "Run the engine room with the Chief Engineer", "STCW III/2 certificate"),
        ("Able Seaman", "deck", "entry", "Assist with mooring and deck maintenance", "Valid rating certificate"),
        ("Crewing Coordinator", "business", "mid", "Plan crew changes and documentation", "Experience in marine crewing"),
        ("Marine Electrician", "engine", "mid", "Maintain vessel electrical systems", "Diploma in electrical engineering")]),
    ("Coral Coast Airlines", "aviation", "Mombasa", "links the coast with inland destinations", [
        ("Senior Cabin Crew", "cabin", "senior", "Lead the cabin team on each flight", "Previous cabin crew experience"),
        ("Ramp Agent", "ground", "entry", "Load baggage and service aircraft", "Airside safety awareness"),
        ("Reservations Officer", "business", "entry", "Manage bookings and ticketing", "IATA ticketing certificate"),
        ("Load Controller", "ground", "mid", "Prepare load and trim sheets", "Load control certificate")]),
    ("Rift Aviation", "aviation", "Eldoret", "runs charter, cargo and maintenance services", [
        ("Avionics Technician", "aero", "mid", "Repair navigation and communication systems", "Diploma in avionics"),
        ("Aircraft Stores Controller", "aero", "mid", "Receive, track and issue aircraft parts", "Aviation stores experience")]),
    ("Coastline Shipping", "marine", "Mombasa", "handles shipping agency and freight services", [
        ("Freight Forwarding Officer", "logistics", "entry", "Prepare shipping and customs documents", "Diploma in clearing and forwarding"),
        ("Ship Agency Executive", "logistics", "mid", "Coordinate vessel calls and clearances", "Shipping agency experience")]),
    ("Lamu Gateway Terminals", "marine", "Lamu", "handles cargo and vessel services", [
        ("Port Operations Supervisor", "logistics", "senior", "Lead berth and yard shift teams", "Degree in maritime or logistics studies"),
        ("Crane Operator", "logistics", "mid", "Load and discharge cargo safely", "Crane operator certificate")]),
    # Companies with one opening
    ("Lakeside Air", "aviation", "Kisumu", "serves the Lake Victoria region", [("Captain - Cessna Caravan", "flight", "command", "Command regional charter flights", "ATPL or CPL with 2,500 flying hours")]),
    ("Highland Aero Services", "aviation", "Nanyuki", "supports charter and conservation flying", [("Aircraft Mechanic", "aero", "entry", "Assist with scheduled inspections", "Certificate in aeronautical engineering")]),
    ("Tsavo Air Charters", "aviation", "Nairobi", "flies safari charters", [("Charter Sales Executive", "business", "mid", "Win and manage charter bookings", "Sales experience in travel or aviation")]),
    ("Mara Skylink", "aviation", "Nairobi", "connects Nairobi with safari airstrips", [("Bush Pilot", "flight", "mid", "Fly passengers into unpaved airstrips", "CPL with bush flying experience")]),
    ("Wilson Hangar Works", "aviation", "Nairobi", "maintains light aircraft", [("Aircraft Sheet Metal Technician", "aero", "mid", "Carry out structural repairs", "Sheet metal repair experience")]),
    ("Nyota Helicopters", "aviation", "Nairobi", "offers helicopter charter services", [("Helicopter Pilot", "flight", "senior", "Fly charter and survey missions", "CPL(H) or ATPL(H)")]),
    ("Jambo Cargo Airlines", "aviation", "Nairobi", "moves air cargo across the region", [("Cargo Acceptance Officer", "ground", "entry", "Check and document cargo shipments", "Dangerous goods training")]),
    ("Swara Flight Academy", "aviation", "Malindi", "trains new pilots", [("Flight Instructor", "flight", "senior", "Deliver ground and flight lessons", "Flight instructor rating")]),
    ("Kifaru Ground Services", "aviation", "Mombasa", "provides airport ground handling", [("Ground Support Equipment Mechanic", "ground", "mid", "Service tugs, loaders and power units", "Diploma in automotive engineering")]),
    ("Tana Aviation Fuels", "aviation", "Nairobi", "supplies and dispenses aviation fuel", [("Aircraft Refuelling Operator", "ground", "entry", "Fuel aircraft and run quality checks", "Valid heavy vehicle driving licence")]),
    ("Angani Catering", "aviation", "Nairobi", "prepares inflight meals", [("Inflight Catering Supervisor", "business", "mid", "Oversee meal preparation and loading", "Food safety certification")]),
    ("Twiga Air Ambulance", "aviation", "Nairobi", "provides medical evacuation flights", [("Flight Nurse", "cabin", "mid", "Care for patients during evacuation flights", "Registered nurse with critical care training")]),
    ("Equator Aerotech", "aviation", "Eldoret", "repairs aircraft components", [("Quality Assurance Officer", "aero", "senior", "Audit maintenance processes and records", "Aviation quality auditor training")]),
    ("Samawati Travel Aviation", "aviation", "Kisumu", "sells air travel services", [("Air Ticketing Consultant", "business", "entry", "Issue and change passenger tickets", "IATA diploma")]),
    ("Victoria Ferries", "marine", "Kisumu", "carries passengers and goods across Lake Victoria", [("Ferry Captain", "deck", "command", "Command passenger and vehicle ferries", "Inland waters master certificate")]),
    ("Kilindini Offshore", "marine", "Mombasa", "supports offshore and harbour projects", [("Deck Officer", "deck", "mid", "Keep a safe navigational watch", "STCW II/1 certificate")]),
    ("Pwani Dive Works", "marine", "Mombasa", "inspects and repairs underwater structures", [("Commercial Diver", "deck", "mid", "Perform underwater inspection and repair", "Commercial diving certificate")]),
    ("Dhow Coast Cruises", "marine", "Malindi", "runs coastal leisure cruises", [("Cruise Steward", "deck", "entry", "Serve and safeguard guests on board", "Hospitality certificate")]),
    ("Nyali Boatyard", "marine", "Mombasa", "builds and repairs small craft", [("Marine Welder", "engine", "mid", "Weld hulls and marine fittings", "Coded welder certificate")]),
    ("Shimoni Fisheries Fleet", "marine", "Kwale", "operates offshore fishing vessels", [("Refrigeration Technician", "engine", "mid", "Maintain onboard cold storage", "Diploma in refrigeration")]),
    ("Bandari Freight Solutions", "marine", "Mombasa", "clears and forwards cargo", [("Customs Declarant", "logistics", "mid", "Lodge customs entries", "Customs agency certificate")]),
    ("Mtwapa Marine Academy", "marine", "Kilifi", "trains seafarers", [("Maritime Safety Instructor", "deck", "senior", "Teach STCW safety courses", "Maritime instructor training")]),
    ("Funzi Island Transfers", "marine", "Kwale", "moves visitors by boat", [("Boat Coxswain", "deck", "entry", "Operate passenger boats safely", "Coxswain licence")]),
    ("Ziwa Cargo Lines", "marine", "Kisumu", "ships cargo on Lake Victoria", [("Chief Engineer", "engine", "command", "Manage all vessel machinery", "Chief Engineer certificate of competency")]),
    ("Kipevu Tank Terminals", "marine", "Mombasa", "stores and transfers bulk liquids", [("HSE Officer", "logistics", "mid", "Lead safety inspections and training", "Occupational safety certification")]),
    ("Mkanda Towage", "marine", "Lamu", "provides towing and mooring support", [("Mooring Hand", "deck", "entry", "Secure and release vessels", "Physical fitness for marine work")]),
    ("Watamu Ocean Safaris", "marine", "Malindi", "runs marine tours", [("Outboard Engine Mechanic", "engine", "entry", "Service and repair outboard engines", "Certificate in marine or motor mechanics")]),
    ("Tudor Marine Surveyors", "marine", "Mombasa", "surveys vessels and cargo", [("Marine Surveyor", "deck", "senior", "Survey vessels and write reports", "Master Mariner or naval architecture background")]),
    ("Likoni Crewing Agency", "marine", "Mombasa", "recruits crew for regional vessels", [("Ship's Cook", "deck", "entry", "Prepare crew meals and manage stores", "Ship's cook certificate")]),
    ("Homa Bay Boatworks", "marine", "Homa Bay", "maintains lake vessels", [("Fibreglass Boat Technician", "engine", "entry", "Repair and finish fibreglass hulls", "Experience in boat repair")]),
]

BENEFITS = "Medical cover\nPaid annual leave\nPension scheme\nRole-specific training"


class Command(BaseCommand):
    help = "Load 50 fictional sample jobs"

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Remove old sample jobs that have no applications")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["reset"]:
            Job.objects.filter(company__email__endswith=".example", applications__isnull=True).delete()

        n = 0
        for i, (name, sector, city, does, jobs) in enumerate(COMPANIES):
            about = f"{name} {does} from {city}. The company values safety, reliability and staff development."
            slug = "".join(ch for ch in name.lower() if ch.isalnum())
            company, _ = Company.objects.update_or_create(name=name, defaults=dict(
                sector=sector, city=city, about=about, is_verified=True, email=f"careers@{slug}.example"))

            for title, key, level, duty, need in jobs:
                field, duties, needs = FIELDS[key]
                years, education, low, high = LEVELS[level]
                job, _ = Job.objects.update_or_create(company=company, title=title, defaults=dict(
                    sector=sector, field=field, location=city, experience_level=level,
                    min_experience_years=years, education_level=education, salary_min=low, salary_max=high,
                    description=f"{about}\n\nWe are hiring for the role of {title}, based in {city}. Main purpose of the job: {duty.lower()}.\n\nApply through FlyJobs with your CV and certificates before the deadline.",
                    responsibilities="\n".join([duty, *duties.split(";")]),
                    requirements="\n".join([need, f"At least {years} year(s) of relevant experience", *needs.split(";")]),
                    benefits=BENEFITS, deadline=timezone.localdate() + timedelta(days=14 + n % 21),
                    featured=n % 6 == 0))
                # spread posting times so single and multiple listings mix
                Job.objects.filter(pk=job.pk).update(created_at=timezone.now() - timedelta(hours=(i * 7) % 36, minutes=n))
                n += 1

        for title in ["How to write a pilot CV", "Getting your seafarer documents in order"]:
            Article.objects.get_or_create(title=title, defaults={"body": "Sample article. Replace this text in the admin portal."})
        self.stdout.write(f"Loaded {n} jobs. Total: {Job.objects.count()}")