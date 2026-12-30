# AeroMarine (prototype 1: website, employer portal and admin)

Django REST Framework backend with a React (Vite) frontend.

## Requirements

- Python 3.10+
- Node.js 18+
- Windows PowerShell

Check what you have:

```powershell
python --version
node --version
npm --version
```

## First-time setup

Open PowerShell in the main project folder (`job_bank`, the one containing `backend` and `frontend`). You need two terminals.

If you are upgrading from the first zip, use a fresh folder because the database schema changed.

### Terminal 1: backend

```powershell
# Allow scripts in this window only (needed to activate the virtual environment)
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned

cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip
pip install -r requirements.txt

python manage.py makemigrations api
python manage.py migrate
python manage.py seed
python manage.py createsuperuser
python manage.py runserver
```

`createsuperuser` asks you for the admin login details. Leave this terminal running.

### Terminal 2: frontend

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned

cd frontend
npm install
npm run dev
```

## Open the app

| Page | URL |
|---|---|
| Website | http://localhost:5173 |
| Login (admin and employer) | http://localhost:5173/login |
| Employer sign-up | http://localhost:5173/register/employer |
| Admin portal | http://localhost:5173/admin |
| Employer portal | http://localhost:5173/employer |

- **Admin:** log in with the superuser you created.
- **Employer:** sign up, then approve the account as admin under **Admin > Employers**.

## Daily use (after first setup)

Terminal 1:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
cd backend
.\.venv\Scripts\Activate.ps1
python manage.py runserver
```

Terminal 2:

```powershell
cd frontend
npm run dev
```

## Common commands

Run backend commands from `backend` with the virtual environment active.

```powershell
python manage.py makemigrations   # after changing models
python manage.py migrate          # apply database changes
python manage.py test api         # run backend tests
```

Run from `frontend`:

```powershell
npm run build                     # production build
```

## Project structure

```
job_bank/
|-- backend/
|   |-- api/                 # models, serializers, views, urls, security, audit
|   |   \-- management/      # seed command
|   |-- flyjobs/             # Django settings and root urls
|   |-- private_media/       # uploaded files (CVs, logos, ads)
|   |-- manage.py
|   \-- requirements.txt
|-- frontend/
|   |-- public/
|   |-- src/
|   |   |-- assets/
|   |   |-- components/      # layouts and shared UI
|   |   |-- config/
|   |   |-- context/         # authentication
|   |   |-- hooks/
|   |   |-- pages/
|   |   |   |-- admin/
|   |   |   |-- auth/
|   |   |   |-- employer/
|   |   |   \-- website/
|   |   |-- services/        # API client and consent
|   |   |-- styles/          # all CSS
|   |   |-- utils/
|   |   |-- App.jsx
|   |   \-- main.jsx
|   |-- index.html
|   |-- package.json
|   \-- vite.config.js
|-- README.md
\-- SETUP.md
```

## Troubleshooting

| Problem | Fix |
|---|---|
| "running scripts is disabled on this system" | Run the `Set-ExecutionPolicy` line above in that window. |
| `python` is not recognised | Reinstall Python with **Add to PATH** ticked, or use `py` to create the virtual environment. |
| `ModuleNotFoundError` | Activate `.venv`, then run `pip install -r requirements.txt`. |
| "no such table" | Run `python manage.py makemigrations api`, then `python manage.py migrate`. |
| Pages load without data | Check that the backend terminal is still running. |

## Before pushing to Git

`private_media` holds uploaded files, including applicants' CVs. Keep it out of the repository by adding this line to the root `.gitignore`:

```
backend/private_media/
```