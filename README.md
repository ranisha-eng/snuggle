# Snuggle

Snuggle is a pet care web app. Owners keep each pet's health information in one place: profiles, vaccination countdowns, health records, documents, weight history, daily care tasks and appointments. It also helps them find nearby vets, groomers, boarding and trainers.

This is a learning and portfolio project with two goals:

1. Build a working full-stack web app from scratch.
2. Test it properly: a test strategy, test cases and an automated Playwright suite.

The features, screens and rules below come from the interactive web mockup (`Snuggle Web App - Interactive Mockups`). When the mockup and this file disagree, update this file.

## Status

| Area | State |
|---|---|
| UI mockup (web, all screens) | Done |
| Tools installed, project folders, Git | Done |
| Backend `/health` endpoint and first pytest | Done |
| Frontend page that calls the backend | Done |
| Playwright smoke test and login tests | Done |
| Feature work (M1 to M8) | M1 done, M2 in progress: Pets page and add-pet wizard done, pet profile next |
| QA documents | Not started |

## Contents

1. [Features by screen](#features-by-screen)
2. [Reference data](#reference-data)
3. [Business rules](#business-rules)
4. [Messages and validation](#messages-and-validation)
5. [Data model](#data-model)
6. [Architecture](#architecture)
7. [Tech stack](#tech-stack)
8. [Project structure](#project-structure)
9. [Getting started](#getting-started)
10. [Running the tests](#running-the-tests)
11. [Testability design](#testability-design)
12. [Roadmap](#roadmap)
13. [API overview](#api-overview)
14. [QA documents](#qa-documents)
15. [Conventions](#conventions)
16. [Out of scope](#out-of-scope)

---

## Features by screen

### Accounts

| Screen | What the user can do |
|---|---|
| Log in | Email and password, "Forgot password?" link, link to sign up |
| Sign up | Create an account, then go straight to the add-pet wizard |
| Forgot password | Enter an email and get a reset link by email |
| Account | Edit profile, choose reminders and channel, invite family or caregivers, change password, export data, log out, delete account |

### Add-pet wizard (first run, and from "Add pet")

| Step | Fields |
|---|---|
| 1. Basics | Name, species (Dog, Cat, Other), breed, birth date, gender (Male, Female), photo |
| 2. Health basics | Weight with unit (kg or lb), microchip number, allergies, blood group (all optional) |
| 3. Vaccinations | Vaccine name, last given date, next due date (optional) |

Steps 2 and 3 can be skipped. The last screen confirms that reminders will be sent before any vaccination is due.

### App shell

- Sidebar: Home, Pets, Calendar, Documents, Find Care, Account, plus the list of the user's pets.
- Top bar: global search (pets, records, documents, vets) and a notifications bell with read and unread items.
- Quick-add menu: add a record, document, appointment or pet from anywhere.

### Home

- Next vaccination countdown for the selected pet, with a status chip (see [Business rules](#business-rules)).
- Daily care checklist: tick items, add a custom task, "x of y done" counter.
- At-a-glance details, upcoming visits and recent activity.

### Pets

- Search by name or breed, filter by species.
- Each card shows the next vaccination and its status, care progress (x of y) and the latest weight.
- Archived pets sit in a separate section with **Restore** and **Delete**.

### Pet profile

| Tab | Content |
|---|---|
| Overview | Details with inline edit (name, breed, microchip and so on), weight chart, **Add weight** |
| Health | Health records list (check-up, illness, injury, surgery, medication, treatment, other) |
| Vaccines | Vaccination history and the next due date |
| Documents | The pet's uploaded documents |

Header actions: Edit profile, Vet summary (downloads a PDF), Archive, Delete, Add record.

### Records and documents

| Item | Fields |
|---|---|
| Vaccination | Pet, vaccine, date given, next due date, clinic, notes, cost, attachment |
| Health record | Pet, type, title, date, clinic, notes, cost, attachment |
| Document | Pet, name, type, file |

Documents page: filter by pet and type, search, upload, download, delete.

### Calendar

- Month grid with markers for visits and vaccination due dates.
- Pick a day to see its items. Book an appointment (pet, title, clinic, date, time) or cancel one.

### Find care

- Categories: Vets, Groomers, Boarding, Trainers. Search by area, or use the current location.
- List with distance, open or closed state and services, plus a map.
- Per provider: call, get directions, book (opens the appointment form prefilled), save.

---

## Reference data

| Item | Values |
|---|---|
| Species | Dog, Cat, Other |
| Gender | Male, Female |
| Weight unit | kg, lb |
| Blood group | Unknown, DEA 1.1+, DEA 1.1-, Type A, Type B |
| Vaccines | Rabies, DHPP, Leptospirosis, Kennel cough, FVRCP, Other |
| Health record types | Check-up, Illness, Injury, Surgery, Medication, Treatment, Other |
| Document types | Vaccine card, Medical report, Prescription, Insurance, Other |
| Provider categories | Vets, Groomers, Boarding, Trainers |
| Reminder channels | Push, Email, SMS |

Reminder preferences (each is an on/off switch):

| Preference | Timing |
|---|---|
| Vaccination reminders | 14, 7 and 1 day before due |
| Overdue alerts | Once, the day after the due date |
| Daily care nudge | Evening, if care is not ticked |
| Appointment reminders | The day before and 2 hours before |
| Weekly summary | Sunday morning, one email |

---

## Business rules

1. **Next vaccination** is the earliest upcoming due date among the pet's vaccines. With none scheduled, the card says "None scheduled" and asks the user to add one.
2. **Status chip:** Overdue when the due date is before today, Due soon when it is 0 to 14 days away, On track when it is more than 14 days away. The countdown reads "x days left", "1 day left" or "x days overdue".
3. Adding a vaccine with the same name and a new due date replaces the old due date, so only one upcoming date per vaccine remains.
4. **Delete pet** removes the pet and its records, documents and appointments. **Archive** hides the pet and keeps everything; **Restore** brings it back.
5. The last remaining active pet cannot be deleted. The user must add another pet first.
6. Deleting a pet needs confirmation, with "Archive instead" offered.
7. Documents accept PDF, JPG and PNG files, up to 20 MB each.
8. A user can only see and change data in their own household. Invited family members share that household's data.
9. Care tasks reset each day. Custom tasks belong to one pet.
10. All date logic uses one `today()` function, so tests can freeze the date.
11. Passwords need at least 8 characters (128 at most).
12. A password reset link works once, for 1 hour, and only the newest link works. Resetting a password logs the user out everywhere.
13. A pet needs only a name and species. The microchip number, if given, has 15 digits, and the birth date cannot be in the future.

Proposed (not shown in the mockup, confirm before building): weight must be a positive number; a due date cannot be before the given date.

---

## Messages and validation

The mockup shows these confirmation and error messages. Keep the wording so tests can assert on it.

| Situation | Message |
|---|---|
| Profile saved | Profile updated |
| Account saved | Account updated |
| Password changed | Password updated |
| Reset link requested | If an account exists for this email, we have sent a reset link. It works for 1 hour. |
| Reset link not valid | This link is invalid or has expired |
| Record saved | Health record saved for {pet} |
| Document saved | Document saved for {pet} |
| Appointment booked | Appointment booked for {pet} |
| Appointment cancelled | Appointment cancelled |
| Weight saved | Weight saved |
| Weight missing | Enter a weight first |
| Invite sent | Invite sent |
| Invalid invite email | Enter a valid email |
| Only pet deleted | Add another pet before deleting your only one |
| Vet summary | Vet summary for {pet} is downloading as PDF |
| Data export | Your data export will arrive by email |

API errors use one shape: `{ "code": "...", "message": "...", "fields": { "name": "..." } }`.

---

## Data model

```mermaid
erDiagram
  HOUSEHOLD ||--o{ USER : has
  HOUSEHOLD ||--o{ PET : owns
  PET ||--o{ VACCINATION : has
  PET ||--o{ HEALTH_RECORD : has
  PET ||--o{ WEIGHT : has
  PET ||--o{ CARE_TASK : has
  PET ||--o{ DOCUMENT : has
  PET ||--o{ APPOINTMENT : has
  USER ||--o{ SAVED_PROVIDER : saves
  USER ||--o{ NOTIFICATION : receives
  PROVIDER ||--o{ SAVED_PROVIDER : "is saved as"
  PET {
    int id PK
    string name
    string species
    string breed
    date birth_date
    string gender
    string blood_group
    string allergies
    string microchip
    bool archived
  }
  VACCINATION {
    int id PK
    string vaccine
    date given_on
    date next_due
    string clinic
  }
```

Other tables: `reminder_preference` (per user), `invite` (email, status).

---

## Architecture

```mermaid
flowchart LR
  B[Browser: React app] <-->|HTTP and JSON| A[FastAPI backend]
  A --> D[(SQLite)]
  A --> F[Uploads folder]
  A --> E[Email service]
  B --> M[OpenStreetMap tiles]
  PW[Playwright] -.-> B
  PT[pytest] -.-> A
```

The frontend talks only to the backend. Only the backend reads the database and uploaded files. Dotted lines are tests.

---

## Tech stack

All tools are free for development.

| Layer | Choice | Why |
|---|---|---|
| Backend | Python 3.12, FastAPI, Uvicorn | Quick to build, automatic API docs at `/docs` |
| Data | SQLModel (SQLAlchemy), Alembic, SQLite | No database server, tracked migrations (Postgres later) |
| Auth | argon2 password hashing, JWT in an httpOnly cookie | Secure by default |
| Frontend | React, Vite, TypeScript | Real browser behaviour to test |
| UI | Tailwind CSS | Matches the mockup with short class names |
| Front-end data | React Router, TanStack Query, React Hook Form, Zod | Routing, API caching, forms and validation |
| Map | Leaflet with OpenStreetMap | Free, no card or key |
| Backend tests | pytest, httpx | Fast unit and API tests |
| End-to-end tests | Playwright (TypeScript), axe-core | UI and API tests, accessibility scans |
| Quality | ESLint, ruff, GitHub Actions | Linting and automatic test runs |

---

## Project structure

```
snuggle/
  backend/                FastAPI application
    app/
      main.py             app entry point and /health
      config.py           settings read from .env
      db.py               database engine and sessions
      models.py           database tables
      schemas.py          request and response shapes
      security.py         password hashing and tokens
      clock.py            today() used for all date logic
      test_support.py     test-only routes (reset, seed, clock)
      routers/            auth, pets, vaccinations, records, weights, care,
                          documents, appointments, providers, account,
                          search, notifications
      services/           business rules, such as next vaccination
    alembic/              database migrations
    tests/                pytest tests
    requirements.txt
    .env.example
  frontend/               React + Vite + TypeScript
    src/
      pages/              Login, Signup, Onboarding, Home, Pets, PetProfile,
                          Calendar, Documents, FindCare, Account
      components/  api/  hooks/  lib/
  e2e/                    Playwright suite
    tests/  pages/  fixtures/  data/
  docs/                   QA documents and diagrams
  .github/workflows/      CI pipeline
  README.md
```

---

## Getting started

Windows commands are shown. Use PowerShell, or Command Prompt where noted.

**Prerequisites:** Python 3.12 or newer (`python --version`), Node.js LTS 20.19+ or 22.12+ (`node --version`), Git (`git --version`), VS Code.

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # Command Prompt: .venv\Scripts\activate.bat
pip install -r requirements.txt
uvicorn app.main:app --reload
```

- API: http://localhost:8000
- Interactive docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health returns `{"status":"ok"}`

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

- App: http://localhost:5173. Requests to `/api` are forwarded to port 8000.

Run each server in its own terminal.

### 3. Environment variables (`backend/.env`)

Copy `.env.example` to `.env`. Never commit `.env`.

| Variable | Example | Purpose |
|---|---|---|
| `APP_ENV` | `dev` | `dev`, `test` or `prod`. Test-only routes exist only when `test` |
| `SECRET_KEY` | long random text | Signs login tokens |
| `DATABASE_URL` | `sqlite:///./snuggle.db` | Database location |
| `UPLOAD_DIR` | `./uploads` | Where documents are stored |
| `FRONTEND_URL` | `http://localhost:5173` | Start of the links in emails |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed browser origins |

---

## Running the tests

| Suite | Command | Folder |
|---|---|---|
| Backend | `python -m pytest` | `backend` (virtual environment active) |
| Smoke | `npx playwright test --grep "@smoke"` | `e2e` |
| Regression | `npx playwright test --grep "@regression"` | `e2e` |
| Accessibility | `npx playwright test --grep "@a11y"` | `e2e` |
| API | `npx playwright test --grep "@api"` | `e2e` |
| Report | `npx playwright show-report` | `e2e` |

Playwright starts its own backend (port 8001), frontend (port 5174) and database (`backend/snuggle_test.db`), so your own servers can stay running and your data is not touched. Run `npm install` and `npx playwright install chromium` in `e2e` once first. No tests are tagged `@a11y` or `@api` yet.

---

## Testability design

These choices make the app easy to test and are part of the build, not an extra.

- Every button, field, message and list item has a `data-testid`, for example `login-email`, `pet-card-bruno`, `vaccine-status`.
- Test-only routes `POST /test/reset`, `POST /test/seed` and `POST /test/clock` work only when `APP_ENV=test`.
- Seed data matches the mockup: pets Bruno (dog, Rabies due 20 Dec 2026), Misty (cat) and Coco (rabbit, archived).
- The frozen test date is 10 Dec 2026, so Bruno's Rabies booster is 10 days away and "Due soon".
- Map and email use switchable fakes in tests.
- Errors share one shape (see [Messages and validation](#messages-and-validation)).

---

## Roadmap

- [x] M0 Setup: tools, folders, Git, health endpoint, first test
- [x] Playwright smoke test and first push to GitHub
- [x] M1 Sign up, log in, log out, forgot password
- [ ] M2 Pets and the add-pet wizard (add, edit, search, filter, archive, restore, delete)
- [ ] M3 Health data: vaccinations, health records, weights
- [ ] M4 Home: countdown, daily care, upcoming visits, activity
- [ ] M5 Documents: upload, filter, download, delete
- [ ] M6 Calendar: month view, book and cancel appointments
- [ ] M7 Find care: search, map, save, call, directions
- [ ] M8 Account: reminders, family invites, change password, export, delete account
- [ ] QA documents, full Playwright suite, GitHub Actions
- [ ] Deploy and portfolio write-up

For each milestone: build the backend, the screen and the tests together, then commit.

---

## API overview

Planned routes. All except sign up, log in and forgot password need a logged-in user.

| Area | Routes |
|---|---|
| Auth | `POST /auth/signup`, `/auth/login`, `/auth/logout`, `/auth/forgot`, `/auth/reset` |
| Pets | `GET /pets`, `POST /pets`, `GET /pets/{id}`, `PATCH /pets/{id}`, `POST /pets/{id}/archive`, `POST /pets/{id}/restore`, `DELETE /pets/{id}` |
| Health | `/pets/{id}/vaccinations`, `/pets/{id}/records`, `/pets/{id}/weights` (list and create), plus update and delete by id |
| Care | `/pets/{id}/care` (list, add task), `PATCH /care/{taskId}` (tick) |
| Documents | `GET /documents`, `POST /documents` (upload), `GET /documents/{id}/download`, `DELETE /documents/{id}` |
| Appointments | `GET /appointments`, `POST /appointments`, `DELETE /appointments/{id}` |
| Providers | `GET /providers?category=&q=`, `POST /providers/{id}/save` |
| Account | `GET` and `PATCH /account`, `PUT /account/password`, `POST /account/invites`, `POST /account/export`, `DELETE /account` |
| Other | `GET /search?q=`, `GET /notifications`, `GET /pets/{id}/summary.pdf`, `GET /health` |

---

## QA documents

Kept in `docs/`.

| File | Purpose |
|---|---|
| `test-strategy.md` | Test levels, tools, environments, risks, entry and exit criteria |
| `test-plan.md` | Scope, schedule and responsibilities per milestone |
| `test-cases.csv` | Test cases with ID, area, steps, expected result, priority, automated or manual |
| `traceability.md` | Feature to requirement to test case to automated test |
| Defect log | GitHub Issues with labels for severity and area |

Test case IDs follow `TC-<AREA>-<NUMBER>`, for example `TC-AUTH-001`. Playwright test titles repeat the ID so results trace back to the case.

---

## Conventions

- Branch `main` always works. Use short feature branches such as `m1-auth`.
- Commit messages are short and in the present tense: "Add login form".
- Backend files use `snake_case`. Frontend components use `PascalCase`.
- Playwright: Page Objects for screens, fixtures for set-up, locate by test id.
- Never commit `.env`, `.venv`, `node_modules`, databases or uploaded files.

---

## Out of scope

Native mobile apps, payments, real appointment booking with clinics, push delivery to phones, multi-language support and an admin panel. Phone call and directions buttons only open the phone or maps link.
