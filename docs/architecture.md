# Mentoria: System Architecture

This document describes how Mentoria is put together: the main parts, how a request travels through them, and how the system runs in development and CI.

Status as of December 2026: the frontend, the Django API (auth, courses, lectures, tutors/mentors listing) and PostgreSQL are working. Zoom, Stripe and paid-file delivery are **planned** for Iterations 2 and 3. They are drawn with dashed lines below.

## 1. System diagram

```mermaid
flowchart LR
    user(["Browser<br/>(student, educator, tutor, mentor, admin)"])

    subgraph FE["Frontend: React + TypeScript (Vite)"]
        pages["pages/ + components/"]
        ctx["context/<br/>AuthContext, LanguageContext"]
        apiclient["api/client.ts<br/>fetch + JWT"]
        pages --> ctx
        pages --> apiclient
        ctx --> apiclient
    end

    subgraph BE["Backend: Django 5 + Django REST Framework  (/api/v1/)"]
        accounts["accounts<br/>User, roles, JWT auth"]
        courses["courses<br/>courses, lessons, enrolments"]
        lectures["lectures<br/>recorded + live lectures"]
        bookings["bookings<br/>tutor/mentor profiles,<br/>availability, bookings, reviews"]
        placement["placement<br/>adaptive tests, levels, matching"]
        payments["payments<br/>Stripe test mode / fake service"]
        integrations["integrations<br/>Zoom API client"]
        admin["Django admin<br/>/admin/"]
    end

    db[("PostgreSQL 16")]
    media[("Media storage<br/>MEDIA_ROOT on the server")]
    zoom["Zoom Meeting API<br/>(Server-to-Server OAuth)"]
    stripe["Stripe<br/>(test mode)"]

    user --> FE
    apiclient -- "HTTPS + JSON<br/>Authorization: Bearer token" --> BE
    user -- "admins only" --> admin

    BE --> db
    courses -. "videos, PDFs<br/>(enrolment checked)" .-> media
    lectures -. "recordings" .-> media
    bookings -. "session confirmed" .-> integrations
    lectures -. "live lecture scheduled" .-> integrations
    courses -. "paid enrolment" .-> payments
    bookings -. "paid session" .-> payments
    integrations -. "create meeting,<br/>store join link" .-> zoom
    payments -. "checkout" .-> stripe
```

Solid lines exist today. Dashed lines are planned.

## 2. The parts

### Frontend (`frontend/`)
A single-page app built with React 18 and TypeScript. Vite is used only as the dev server and build tool.
- **`pages/`**: one component per screen (Home, Courses, CourseDetail, Tutors, Mentors, Lectures, Login, Register, Dashboard, ...). Routing uses `react-router-dom`.
- **`api/client.ts`**: the only place that talks to the backend. It uses the built-in `fetch`, adds the `Authorization: Bearer <access token>` header, and refreshes the access token once on a 401.
- **`api/tokens.ts`**: keeps the access token (30 min) and refresh token (7 days) in `localStorage`.
- **`context/AuthContext`**: holds the logged-in user for the whole app. **`context/LanguageContext`** switches between the English and Uzbek JSON files in `i18n/`.
- Styling is plain CSS. No UI or i18n library.

### Backend (`backend/`)
A Django 5 project (`config/`) with Django REST Framework. All endpoints live under `/api/v1/`.
- **Security defaults** (`config/settings.py`): JWT authentication (`djangorestframework-simplejwt`) on every request, and `IsAuthenticated` as the default permission. A public endpoint has to opt out on purpose with `AllowAny`. Login and registration are rate-limited. CORS only allows the frontend's origin.

| App | Responsibility | Status |
|---|---|---|
| `accounts` | Custom `User` model (log in with e-mail, `role` field: student, educator, tutor, mentor, admin). Register, login, token refresh, `/me/`, `/me/educator-profile/`. Creates the matching tutor/mentor profile on sign-up. | Working |
| `courses` | Subjects, courses, lessons (video / PDF / quiz), enrolments, progress. Public list with filters (subject, level, language, price). | Models + public read API |
| `lectures` | Free open lectures: recorded library and scheduled live lectures with registration. | Models + public read API |
| `bookings` | Tutor and mentor profiles, weekly availability, bookings (no double-booking: transaction + overlap check), ratings and reviews. Tutors and mentors share one booking engine. | Models, public listing API, own profile (`/me/tutor-profile/`, `/me/mentor-profile/`) and own time slots (`/me/slots/`) |
| `placement` | Rule-based adaptive placement tests, levels (Beginner/Intermediate/Advanced, CEFR for English), and the weighted tutor-matching score. | Models |
| `payments` | Payment records and a payment service with one interface: Stripe test mode, or a fake service if Stripe can't be used from Uzbekistan. | Models |
| `integrations` | Zoom Meeting API client: creates a meeting and returns the join link. | Planned |

- **Django admin** (`/admin/`) is used for approving courses, verifying tutors and mentors, and handling reports.
- **Media storage**: uploaded videos and PDFs are saved under `MEDIA_ROOT` on the server. Paid files will be served only after the backend checks the user's enrolment.
- **E-mail**: Django's built-in e-mail sending (printed to the console in development).

### Database
PostgreSQL 16. Each Django app owns its tables and creates them through migrations. The full model is in [er-diagram.md](er-diagram.md).

### External services (planned)
- **Zoom Meeting API**: when a tutoring/mentoring session is confirmed, or a live lecture is scheduled, `integrations` creates a Zoom meeting (Server-to-Server OAuth) and the join link is stored on the booking or lecture. We do not build our own video calls.
- **Stripe (test mode)**: used by `payments` for paid courses and paid sessions. No real money moves.

## 3. How a request flows

### Example 1: Login

```mermaid
sequenceDiagram
    actor U as User
    participant P as Login page (React)
    participant A as AuthContext
    participant C as api/client.ts
    participant B as Django API (accounts)
    participant DB as PostgreSQL

    U->>P: types e-mail + password, clicks "Log in"
    P->>A: login(email, password)
    A->>C: api.login(email, password)
    C->>B: POST /api/v1/auth/login/ {email, password}
    Note over B: LoginView: login throttle checks the rate limit
    B->>B: LoginSerializer lowercases the e-mail
    B->>DB: find user by e-mail
    DB-->>B: user row (hashed password)
    B->>B: check password hash, build JWT pair
    B-->>C: 200 {access, refresh}  (or 401 on bad credentials)
    C->>C: saveTokens() in localStorage
    A->>C: api.getMe()
    C->>B: GET /api/v1/me/  (Authorization: Bearer access)
    B-->>C: 200 {id, email, role, verification_status, ...}
    C-->>A: user
    A->>A: setUser(user)
    A-->>P: done
    P->>U: redirect to the page the user came from (or the dashboard)
```

1. The Login page checks that the fields are filled in and calls `login()` from `AuthContext`.
2. `AuthContext` calls `api.login()`, which sends `POST /api/v1/auth/login/` with the e-mail and password as JSON.
3. `LoginView` (simplejwt's `TokenObtainPairView` with our `LoginSerializer`) applies the login rate limit, lowercases the e-mail, and checks the password against the hash in the database.
4. If the credentials are correct, it returns an **access** token (30 minutes) and a **refresh** token (7 days). Otherwise it returns `401` and the page shows an error.
5. The client saves both tokens. `AuthContext` then calls `GET /api/v1/me/` to load the user's profile and role, and stores the user.
6. The Login page sees a logged-in user and redirects. From now on every request carries `Authorization: Bearer <access>`. When the access token expires, the client calls `/auth/refresh/` once and repeats the request. If the refresh token has also expired, the user is logged out.

### Example 2: List courses

```mermaid
sequenceDiagram
    actor U as User
    participant P as Courses page (React)
    participant C as api/client.ts
    participant V as CourseViewSet (courses)
    participant DB as PostgreSQL

    U->>P: opens /courses, picks subject and level
    P->>C: getCourses({subject, level})
    C->>V: GET /api/v1/courses/?subject=math&level=beginner
    Note over V: AllowAny, so no login needed
    V->>V: get_queryset(): only APPROVED courses,<br/>apply subject/level/language/price filters
    V->>DB: one SELECT with JOINs (subject, educator)<br/>and COUNT(lessons)
    DB-->>V: rows
    V->>V: CourseListSerializer turns rows into JSON
    V-->>C: 200 [ {id, title, price, level, lesson_count, ...}, ... ]
    C-->>P: course list
    P->>U: renders course cards
```

1. The Courses page calls `getCourses()`, which adds only the filters the user picked (subject, level) to the query string. The page loads again each time a filter changes.
2. `GET /api/v1/courses/` reaches `CourseViewSet`. It is public (`AllowAny`), so no token is needed.
3. `get_queryset()` keeps only **approved** courses (drafts and courses waiting for admin approval are hidden) and applies the optional filters `subject`, `level`, `language`, `min_price`, `max_price` (the page uses the first two for now). Invalid prices give a `400`.
4. `select_related` and `annotate(Count("lessons"))` load the subject, educator and lesson count in a single query instead of one query per course.
5. `CourseListSerializer` turns the results into JSON and the page renders them.

## 4. How it runs

### Local development: Docker Compose
`docker-compose.yml` starts three containers:

| Service | Image | Port | What it does |
|---|---|---|---|
| `db` | `postgres:16` | 5432 | Database. Data is kept in the `db_data` volume. Has a health check (`pg_isready`). |
| `backend` | `backend/Dockerfile` (Python 3.12) | 8000 | Waits for `db` to be healthy, runs `migrate`, then `runserver`. Reads settings from `.env`. |
| `frontend` | `frontend/Dockerfile` (Node) | 5173 | Vite dev server with hot reload. Calls the API at `VITE_API_URL` (default `http://localhost:8000/api/v1`). |

The `backend/` and `frontend/` folders are mounted into the containers, so code changes show up without rebuilding.

```powershell
copy .env.example .env                               # first time only, then fill in values
docker compose up -d                                 # start db, backend, frontend
docker compose exec backend pytest apps/<app> --reuse-db -q   # tests for one app
docker compose exec backend pytest --cov=apps -q    # full suite with coverage
```

Rebuild (`docker compose up -d --build`) only when `requirements.txt`, `package.json` or a Dockerfile changes.

### Continuous integration: GitHub Actions
`.github/workflows/ci.yml` runs on every push and pull request:
1. Starts a `postgres:16` service container (same version as development).
2. Sets up Python 3.12 and installs `backend/requirements.txt` (pip cache enabled).
3. Runs `pytest --cov=apps` against that database with test-only environment variables (no real secrets).

A red CI run means main is broken and has to be fixed before more work goes on top.

### Production (planned, Iteration 4)
The same Docker Compose setup on a DigitalOcean server, with the frontend built into static files (`npm run build`) and `DEBUG=False`.
