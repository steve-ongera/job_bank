# AeroMarine (prototype 1: website + admin)
Needs Python 3.10+ and Node 18+.

Upgrading from the first zip: use a fresh folder (the database schema changed).

## Backend (terminal 1)
    cd backend
    python -m venv .venv
    source .venv/bin/activate        # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py seed
    python manage.py createsuperuser
    python manage.py runserver

## Frontend (terminal 2)
    cd frontend
    npm install
    npm run dev

Website: http://localhost:5173 | Admin portal: http://localhost:5173/admin

## Logins
One page: /login. Admin: your superuser. Employer: sign up at /register/employer, then approve under Admin > Employers.
