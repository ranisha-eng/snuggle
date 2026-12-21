# Snuggle build guide

Beginner steps for building Snuggle one feature at a time. `README.md` says **what** to build (fields, rules, messages). This guide says **in what order and how**.

Finish a step completely, including its "Check it works" list, before starting the next one.

- [Words you will meet](#words-you-will-meet)
- [The routine for every step](#the-routine-for-every-step)
- [Step 0: Playwright smoke test](#step-0-playwright-smoke-test)
- [M1: Accounts](#m1-accounts)
- [M2: Pets](#m2-pets)
- [M3: Health data](#m3-health-data)
- [M4: Home](#m4-home)
- [M5: Documents](#m5-documents)
- [M6: Calendar](#m6-calendar)
- [M7: Find care](#m7-find-care)
- [M8: Account and extras](#m8-account-and-extras)
- [Final: automation, QA documents, deployment](#final-automation-qa-documents-deployment)
- [When something goes wrong](#when-something-goes-wrong)

---

## Words you will meet

| Word | Meaning |
|---|---|
| Backend | The Python program that stores data and applies the rules |
| Frontend | The React pages shown in the browser |
| Route (endpoint) | An address on the backend, such as `GET /pets` |
| Model | A Python class that describes one database table |
| Schema | A Python class that describes what a request or reply looks like |
| Migration | A recorded change to the database tables, made with Alembic |
| Component | A reusable piece of a React page |
| Unit or API test | A quick backend test, run with pytest |
| End-to-end test | A test that uses the app in a real browser, run with Playwright |
| Branch | A separate line of work in Git, so `main` always works |

---

## The routine for every step

Every milestone uses the same nine actions. Commands are for PowerShell.

1. **Start a branch** from an up-to-date `main`:
   ```powershell
   cd "$HOME\Documents\snuggle"
   git switch main
   git pull
   git switch -c m1-auth
   ```
2. **Read** the matching parts of `README.md`: screens, business rules, messages.
3. **Model:** add the tables in `backend/app/models.py`, then create and apply a migration (from M1 onwards).
4. **Routes:** add the backend routes. Try each one at http://localhost:8000/docs.
5. **Backend tests:** test the normal case, bad input, and another user's data.
6. **Screen:** build the page. Give every button, field and message a `data-testid`.
7. **Browser test:** add a Playwright test for the main journey.
8. **Run all checks:**
   ```powershell
   cd "$HOME\Documents\snuggle\backend"
   .\.venv\Scripts\python.exe -m pytest
   cd ..\frontend
   npm run lint
   npm run build
   cd ..\e2e
   npx playwright test
   ```
9. **Save and merge.** Read the `git status` list before adding anything:
   ```powershell
   cd "$HOME\Documents\snuggle"
   git status
   git add backend frontend e2e
   git commit -m "Add sign up and log in"
   git push -u origin m1-auth
   ```
   Open a pull request on GitHub, read through your changes, then merge.

**After installing a Python package**, record it with its version in `requirements.txt`. `.\.venv\Scripts\python.exe -m pip show <package>` shows the version.

**To run the app**, use two terminals:

| Terminal | Folder | Command |
|---|---|---|
| 1 | `backend` | `.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload` |
| 2 | `frontend` | `npm run dev` |

---

## Step 0: Playwright smoke test

**Note:** A smoke test answers one question: does the app start and connect? This step was done after M1 Part B, so it includes the login tests too. Every later feature adds its browser tests here.

**Branch:** `step0-playwright`

1. **On a new computer**, install Playwright and its browser once:
   ```powershell
   cd "$HOME\Documents\snuggle\e2e"
   npm install
   npx playwright install chromium
   ```
2. **Know the files:**

   | Path in `e2e` | What it does |
   |---|---|
   | `playwright.config.ts` | Starts a separate backend (8001), frontend (5174) and database for tests |
   | `fixtures/test.ts` | Clears the test data before each test and offers a ready-made user |
   | `pages/` | One file per screen, listing its fields and actions (a "page object") |
   | `tests/` | The tests |

3. **Run the tests.** Your own servers can stay running:
   ```powershell
   npx playwright test
   npx playwright test --grep "@smoke"
   npx playwright show-report
   ```
   Keep the quotes around `"@smoke"`, because PowerShell gives a bare `@` a special meaning.
4. **Watch a test run** in a visible browser, one step at a time: `npx playwright test --ui`
5. **Add a test for a new screen:**
   - Create its page object in `pages/`, using the screen's `data-testid`s.
   - Add it to `fixtures/test.ts`.
   - Write the test, importing `test` and `expect` from `../fixtures/test`.
   - Start the title with the next test case ID, such as `TC-PET-001`.

**Check it works**
- [ ] All tests pass.
- [ ] A test fails if you change its expected text, and passes again when you change it back. This proves it really checks something.
- [ ] `git status` does not list `node_modules`, `playwright-report` or `test-results`.

---

## M1: Accounts

**Note:** Every pet belongs to a household and every user belongs to a household, so accounts come first. This is the hardest milestone because it also sets up the database. Do it in three parts, each with its own branch.

### Part A: database and settings (`m1-database`)

1. **Settings.** Create `backend/.env.example` with the variables listed in the README, then copy it to `.env`. Create `app/config.py` to read them with `python-dotenv`. `.env` holds secrets and is never committed; `.env.example` holds only sample values.
   - Create a secret key: `.\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"`
2. **Connection.** Create `app/db.py` with the database engine and a `get_session()` function that routes will use.
3. **Tables.** Create `app/models.py` with `Household` (id, name) and `User` (id, household_id, name, email, password_hash). Make email unique.
4. **Migrations.** From `backend`, run `.\.venv\Scripts\python.exe -m alembic init alembic`, then:
   - In `alembic/env.py`, import your models, set `target_metadata = SQLModel.metadata`, and use the same `DATABASE_URL` as the app.
   - Pass `render_as_batch=True` to both `context.configure(...)` calls. SQLite needs it for later table changes.
   - Add `import sqlmodel` to `alembic/script.py.mako`.
5. **Create the tables.** Read the generated migration file before applying it:
   ```powershell
   .\.venv\Scripts\python.exe -m alembic revision --autogenerate -m "Add household and user"
   .\.venv\Scripts\python.exe -m alembic upgrade head
   ```
6. **One source for today's date.** Create `app/clock.py` with a `today()` function. Always call it instead of `date.today()`, so tests can freeze the date.
7. **Test-only routes.** Create `app/test_support.py` with `POST /test/reset`, `/test/seed` and `/test/clock`. Register them only when `APP_ENV` is `test`.
8. **Keep test data separate.** Tests delete everything before they start, so they must never use your own database. pytest uses a temporary one (`conftest.py`), and Playwright uses `snuggle_test.db` (Step 0).
9. **pytest settings.** Create `backend/pytest.ini` so pytest does not mistake `test_support.py` for a test:
   ```ini
   [pytest]
   testpaths = tests
   ```

**Check it works**
- [ ] `snuggle.db` appears in `backend` and is not listed by `git status`.
- [ ] `/test/reset` returns 404 when `APP_ENV=dev`.
- [ ] The health and smoke tests still pass.

### Part B: sign up, log in, log out (`m1-login`)

1. **Passwords.** In `app/security.py`, write functions to hash and check a password with argon2. Never store or log the real password.
2. **Login token.** In the same file, create and read a JWT signed with `SECRET_KEY`, with an expiry time. Send it in an `httpOnly`, `SameSite=Lax` cookie, which page scripts cannot read. Also set `Secure` when `APP_ENV=prod`.
3. **Error shape.** Add one error handler so every error looks like `{ "code", "message", "fields" }`.
4. **Routes** in `app/routers/auth.py`: sign up (creates the household and user, then logs in), log in, log out. Add `GET /account`, which returns the logged-in user.
5. **Guard.** Write `get_current_user()`, which returns 401 when nobody is logged in. Every later route uses it.
6. **Frontend set-up:** `npm install react-hook-form zod @hookform/resolvers`. Add React Router and the TanStack Query provider in `main.tsx`, and one shared request helper in `src/api/`.
7. **Pages:** `Login.tsx` and `Signup.tsx`. Send visitors who are not logged in to the login page.
8. **Tests:** wrong password, duplicate email, short password, and the full sign up, log out, log in journey. Keep the backend connection message somewhere, or update the smoke test.

**Check it works**
- [ ] Sign up, refresh the page, and you are still logged in.
- [ ] A wrong email and a wrong password give the same message, so nobody can find out which emails are registered.
- [ ] The database shows a hash, not the password.

### Part C: forgot password (`m1-forgot`)

1. Add a `PasswordReset` table: user, hashed token, expiry time. Delete the row once the link is used. Add `session_version` to `User`; raising it ends every login.
2. Write an email service (`app/email.py`) that prints the email in the backend terminal. Use a real provider only when you deploy.
3. Add `POST /auth/forgot`. Always give the same reply, whether or not the email exists.
4. Add `POST /auth/reset`. Accept each link once, and only before it expires.
5. Build the "forgot" and "choose a new password" pages.

**Check it works**
- [ ] The printed link changes the password, and the old password stops working.
- [ ] Using the link a second time is refused.
- [ ] A second browser that was logged in is logged out.

---

## M2: Pets

**Note:** Pets are the centre of the app; everything later attaches to one. This milestone also introduces the most important rule: users see only their own household's data.

**Branches:** Part A `m2-pets-backend` (actions 1 to 4 and 10), Part B `m2-pets-page` (5 to 7), Part C `m2-pet-profile` (8)

1. **Table:** `Pet`, with the fields in the README data model plus `household_id`. Create and apply a migration.
2. **Safe lookup.** Write one helper, `get_pet_or_404(pet_id, user)`, which finds a pet only inside the user's household. Use it in every pet route.
3. **Routes:** list, create, view, edit, archive, restore, delete.
4. **Rules:** refuse to delete the last active pet, with "Add another pet before deleting your only one". Archiving hides a pet but keeps its data.
5. **App shell:** sidebar and top bar, shown on every logged-in page. Leave links to unfinished pages out for now.
6. **Pets page:** cards, search by name or breed, species filter, and a separate Archived section.
7. **Add-pet wizard:** Basics, Health basics, Vaccinations. Build the first two now; add the third, and the weight field, in M3. Send new users here after sign up.
8. **Pet profile:** the Overview tab with inline edit, and a delete confirmation offering "Archive instead".
9. **Photo:** leave it until M5, which adds file upload.
10. **Seed data:** Bruno, Misty and Coco (archived), as the README describes.

**Check it works**
- [ ] You can add, edit, search, archive, restore and delete a pet.
- [ ] A backend test shows that user B gets 404 for user A's pet, for viewing, editing and deleting.
- [ ] The only active pet cannot be deleted.

---

## M3: Health data

**Note:** This adds the app's main purpose: knowing when vaccinations are due. The status rule is pure date logic, so write and test it before any screen.

**Branch:** `m3-health`

1. **Tables:** `Vaccination`, `HealthRecord`, `Weight`, each with a `pet_id`. Create a migration.
2. **Status rule** in `app/services/vaccinations.py`:
   ```python
   def vaccine_status(next_due, today):
       days = (next_due - today).days
       if days < 0:
           return "Overdue"
       if days <= 14:
           return "Due soon"
       return "On track"
   ```
3. **Test the edges:** due yesterday (Overdue), today (Due soon), in 14 days (Due soon), in 15 days (On track). Mistakes usually hide at the edges.
4. **Next vaccination.** Write a function that picks the pet's next due date. A new due date for the same vaccine replaces the old one, but the history stays.
5. **Routes:** list, create, edit and delete for all three. Use `get_pet_or_404` every time.
6. **Profile tabs:** Health and Vaccines. Add weights and a weight chart to Overview.
7. **Finish M2:** add wizard step 3, and show vaccine status and latest weight on the pet cards.
8. **Delete rule:** deleting a pet must also delete these new rows. Add a test.
9. **Vet summary:** add the PDF download last. A library such as `fpdf2` can create it.

**Check it works**
- [ ] With the date frozen at 10 Dec 2026, Bruno's Rabies shows "Due soon" and "10 days left".
- [ ] Saving an empty weight shows "Enter a weight first".
- [ ] A pet with no vaccines shows "None scheduled".

---

## M4: Home

**Note:** Home mostly displays data you already have. The new part is the daily care checklist, which resets each day.

**Branch:** `m4-home`

1. **Tables:** `CareTask` (pet, title) and `CareCompletion` (task, date). A task is ticked today if it has a row with today's date. That makes the daily reset automatic, with nothing to clear at midnight.
2. **Routes:** list tasks, add a task, tick or untick a task.
3. **Default tasks:** choose a few, such as feeding and a walk, to create with each new pet.
4. **Home page**, one card at a time: pet selector, vaccination countdown, care checklist with "x of y done", at-a-glance details, recent activity.
5. **Upcoming visits:** show "No upcoming visits" for now. M6 fills it in.
6. **Pet cards:** add the care progress.

**Check it works**
- [ ] Ticking a task changes the counter and survives a refresh.
- [ ] Moving the test clock forward one day unticks everything.
- [ ] A custom task added for Bruno does not appear for Misty.

---

## M5: Documents

**Note:** Uploaded files come from outside, so the backend must check them. Browser checks are only a convenience, because they can be bypassed.

**Branch:** `m5-documents`

1. **Table:** `Document` (pet, name, type, original file name, stored file name, size). The file goes in the uploads folder and only its details go in the database.
2. **Ignore uploads:** add `uploads/` to `.gitignore` before uploading anything.
3. **Upload route:** accept PDF, JPG and PNG up to 20 MB. Check the first bytes of the file as well as its extension, and stop reading once it passes the limit.
4. **Safe names:** store files under a random name. Never use the user's file name as a path.
5. **Download and delete routes:** check the household first. Deleting removes both the row and the file.
6. **Documents page:** filter by pet and type, search, upload, download, delete. Add the Documents tab to the pet profile.
7. **Reuse upload** for the pet photo and for record attachments.
8. **Delete rule:** deleting a pet also removes its files.

**Check it works**
- [ ] A downloaded file opens and matches the original.
- [ ] A `.txt` file renamed to `.pdf` is rejected, and so is a file over 20 MB.
- [ ] User B cannot download user A's document.

---

## M6: Calendar

**Note:** The calendar combines new data (appointments) with data you already have (vaccination due dates). Vaccinations are only displayed here, not copied.

**Branch:** `m6-calendar`

1. **Table:** `Appointment` (pet, title, clinic, date, time). Create a migration.
2. **Routes:** list by date range, book, cancel.
3. **Month grid:** work out which days to show, then draw them. Test months starting on different weekdays, and February.
4. **Markers:** use different ones for visits and vaccination due dates, and not colour alone.
5. **Day panel:** clicking a day lists its items, with book and cancel buttons.
6. **Finish M4:** show upcoming visits on Home.
7. **Delete rule:** deleting a pet also deletes its appointments.

**Check it works**
- [ ] A booked visit appears on the right day and on Home, with "Appointment booked for {pet}".
- [ ] A cancelled visit disappears from both.
- [ ] Dates do not move by a day after a refresh. Send dates as `YYYY-MM-DD` text to avoid time zone problems.

---

## M7: Find care

**Note:** Use sample providers stored in your own database. This keeps the app free and the tests predictable. The map only displays them.

**Branch:** `m7-find-care`

1. **Tables:** `Provider` (name, category, address, latitude, longitude, phone, opening hours, services) and `SavedProvider` (user, provider).
2. **Sample data:** add made-up providers in each of the four categories.
3. **Routes:** list with category and search filters, save, and unsave.
4. **List first:** build categories, search and the provider cards before the map.
5. **Distance:** calculate it from the user's location. If location is refused, area search must still work.
6. **Map:** `npm install leaflet react-leaflet`, and `npm install -D @types/leaflet`. Import Leaflet's CSS, and keep the OpenStreetMap credit visible, because it is required.
7. **Actions:** call (`tel:` link), directions (maps link), save, and book, which opens the M6 form already filled in.
8. **Tests:** replace the map images with a fake, so tests do not depend on the internet.

**Check it works**
- [ ] Filters and search change both the list and the map.
- [ ] The page works with location permission refused.
- [ ] "Book" opens the form with the clinic name filled in.

---

## M8: Account and extras

**Note:** This is several small features, so commit after each one. The README roadmap does not give global search, notifications or quick-add a milestone; they are placed here because they need all the earlier data.

**Branch:** one per part, such as `m8-invites`

1. **Profile and password:** edit your details. Ask for the current password before changing it.
2. **Reminder preferences:** a table with one on/off switch per reminder, plus the channel. Send real reminders by email only at first; SMS usually costs money.
3. **Sending reminders:** write one function that finds what is due today and has not been sent, then run it on a schedule. Record what was sent, so nobody gets the same reminder twice.
4. **Notifications bell:** a `Notification` table with read and unread items.
5. **Invites:** an `Invite` table with an email, a one-time token and an expiry. Accepting joins the inviter's household. Decide first what happens if the invited person already has pets of their own.
6. **Global search:** pets, records and documents in the household, plus providers.
7. **Quick-add menu:** links to forms you have already built.
8. **Export:** gather the household's data in one file and send it by email.
9. **Delete account:** ask for the password first. If others share the household, keep the pets for them.

**Check it works**
- [ ] An invited person sees the same pets, and an invite link works only once.
- [ ] Running the reminder function twice sends one email.
- [ ] Search never returns another household's data.
- [ ] A deleted account cannot log in.

---

## Final: automation, QA documents, deployment

**Note:** This turns a working app into a portfolio project. Start the QA documents early: adding test cases during each milestone is much easier than writing them all at the end.

1. **GitHub Actions:** add `.github/workflows/ci.yml` to run pytest, lint, build and Playwright on every push. It normally runs on Linux; the Playwright config already picks the right Python path there, if the virtual environment is in `backend/.venv`.
2. **QA documents** in `docs/`: test strategy, test plan, test cases and traceability, as listed in the README.
3. **Accessibility:** `npm install -D @axe-core/playwright`, scan each page and tag the tests `@a11y`.
4. **Full regression:** cover the main journey of every milestone, tagged `@regression`.
5. **Deploy:** choose a host. Use HTTPS, a new `SECRET_KEY`, `APP_ENV=prod` and a real email service. Many free hosts erase local files on restart, so check where the database and uploads will be kept.
6. **Limit attempts:** before the app is public, limit how often someone can try passwords or ask for reset links.
7. **Portfolio write-up:** add screenshots, a link to the app and a short summary of your testing to the README.

**Check it works**
- [ ] A pull request shows a green tick, and a broken test turns it red.
- [ ] You can sign up and add a pet on the live site.
- [ ] `/test/reset` returns 404 on the live site.

---

## When something goes wrong

| Problem | Try this |
|---|---|
| "Backend is not reachable" | Check that terminal 1 is running and http://localhost:8000/health opens |
| `ModuleNotFoundError` | Use `.\.venv\Scripts\python.exe`, not plain `python`, and run it from `backend` |
| `no such table` | Run `.\.venv\Scripts\python.exe -m alembic upgrade head` |
| Port already in use | Close the other terminal running the same server |
| PowerShell blocks `npm` scripts | Use `npm.cmd` and `npx.cmd` instead |
| Error 422 from the backend | A field is missing or has the wrong type; the reply names it |
| Playwright cannot find an element | Check the `data-testid`, then look at the trace in the report |
| Git commit went wrong | Stop and run `git status` before trying to fix it |

Read the **last** line of a Python error first. It usually names the real problem.

---

## Decisions to make before you build

The README marks these as proposed. Confirm them first:

- [x] Before M1: passwords need at least 8 characters. Confirmed.
- [x] Before M2: microchip numbers have 15 digits. Confirmed.
- [ ] Before M3: weight must be above zero, and a due date cannot be before the given date.
