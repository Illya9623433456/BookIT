# BookIt

[![CI](https://github.com/Illya9623433456/BookIT/actions/workflows/ci.yml/badge.svg)](https://github.com/Illya9623433456/BookIT/actions/workflows/ci.yml)
Event booking platform – browse events, reserve seats, and manage your bookings.
Built with **Node.js + Express** (REST API) and a **vanilla HTML/CSS/JS** frontend, with light and dark mode.

## Live demo

**https://bookit-jzfy.onrender.com**

- API docs (Swagger UI): https://bookit-jzfy.onrender.com/api/docs
- Organizer account: `admin@bookit.dev` / `Admin123!` – or register your own guest account
- Switch the language (🌐 PL/EN) and the theme in the header

> Hosted on Render's free plan: the first request after ~15 minutes of inactivity takes about a minute while the server wakes up.
> The SQLite database is reset on every restart, so the demo always starts with fresh sample data.

## Features

- 🖼️ Event cover photos – resized in the browser (canvas) before upload, sent as a raw body (`express.raw`, no multer), file type checked by magic bytes, cached forever thanks to versioned URLs
- 🎫 QR tickets for confirmed bookings (HMAC-signed code, own QR generator – no extra dependencies) and check-in at the door – a ticket works only once, even if scanned at two doors at the same time
- 🕒 Waiting list for sold-out events – freed seats are offered automatically to the next person in line (first-fit, in the same transaction)
- 👥 Guest list per event for the organizer – bookings joined with users, seat summary calculated in SQL
- 🔎 Browse events with search, category filters and pagination
- 🛡️ Login rate limiting – 5 failed attempts per IP per 15 minutes, then `429 Too Many Requests` with `Retry-After`
- 🎟️ Reserve 1–10 seats – a reservation is held for 10 minutes until you confirm it
- ⏰ Unconfirmed reservations expire automatically and the seats go back to the pool
- 🔒 Registration and login (hashed passwords, JWT), user and admin roles
- 🛠️ Admin panel: create, edit and delete events
- 🌓 Light / dark mode, responsive (mobile-first) design

## Tech stack

| Layer    | Technology |
|----------|------------|
| Backend  | Node.js 22, Express 5, ES modules |
| Database | SQLite (built into Node.js – `node:sqlite`) |
| Auth     | `crypto.scrypt` password hashing, JWT (HS256) |
| Frontend | HTML, CSS (custom properties), vanilla JavaScript modules |

## Run locally

Requires **Node.js 22.5+**.

```bash
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Open http://localhost:3000. On the first start the app creates the database, sample events and an admin account
(`admin@bookit.dev` / `Admin123!` – change it in `.env`). To start from scratch, delete the `data` folder.

**Interactive docs (Swagger UI):** http://localhost:3000/api/docs – every endpoint with request/response examples
and a *Try it out* button. Log in via `POST /api/auth/login`, click **Authorize** and paste the token.
The raw OpenAPI 3 spec is at `/api/openapi.json` (source: `src/docs/openapi.js`).

## API

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | public | Create an account |
| POST | `/api/auth/login` | public | Log in, returns `{ token, user }` |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/events?search=&category=&from=&page=&limit=` | public | List events (paginated) |
| GET | `/api/events/:id` | public | Event details |
| POST / PATCH / DELETE | `/api/events/:id` | admin | Manage events |
| POST | `/api/bookings` | user | Reserve seats `{ eventId, seats }` |
| GET | `/api/bookings/me` | user | My bookings |
| POST | `/api/bookings/:id/confirm` | owner | Confirm a pending booking |
| POST | `/api/bookings/:id/cancel` | owner / admin | Cancel and release seats |
| POST | `/api/events/:id/waitlist` | user | Join the waiting list `{ seats }` |
| DELETE | `/api/events/:id/waitlist` | user | Leave the waiting list |
| GET | `/api/waitlist/me` | user | My waiting list entries with position |
| GET | `/api/bookings/:id/ticket` | owner | QR ticket of a confirmed booking |
| GET | `/api/tickets/:code` | admin | Check a ticket (valid / used / invalid) |
| POST | `/api/tickets/:code/check-in` | admin | Let the guest in (only once) |
| GET | `/api/events/:id/image` | public | Event cover image |
| PUT | `/api/events/:id/image` | admin | Upload / replace the cover (raw JPEG, PNG or WebP, max 2 MB) |
| DELETE | `/api/events/:id/image` | admin | Remove the cover |

## Key decisions

- **Layered architecture + dependency injection** – routes → controllers → services → repositories.
- **No overbooking** – seats are taken with one atomic query inside a transaction:
  `UPDATE events SET available_seats = available_seats - ? WHERE id = ? AND available_seats >= ?`.
  If five people try to book the last seat at the same time, exactly one succeeds.
- **Security** – salted scrypt password hashing, parameterized SQL (no SQL injection),
  HTML escaping on the frontend (no XSS), the same error for wrong email and wrong password.
- **Central error handling** – the API always returns `{ "error": { "message", "details" } }`.

## Run with Docker

```bash
cp .env.example .env
docker compose up --build
```

The app is available at http://localhost:3000 (Swagger UI at http://localhost:3000/api/docs).

- `Dockerfile` – `node:22-alpine`, production dependencies only (`npm ci --omit=dev`), runs as the non-root `node` user, with a `HEALTHCHECK` on `/api/health`.
- `docker-compose.yml` – reads secrets from `.env` and keeps the SQLite database in the named volume `bookit-data`, so data survives `docker compose down` and rebuilds.
- `docker compose down -v` removes the volume as well (fresh database with sample data on the next start).

## Tests

    npm test

| `tests/images.test.js` | admin-only upload (401/403/404), image served with `immutable` cache, new URL after replacing, wrong type (415) and too large (413), removed with the event |
| `tests/tickets.test.js` | ticket only for confirmed bookings, ownership (403), forged code (404), check-in only once, **5 parallel scans → exactly 1 succeeds**, cancelled booking = invalid ticket |
| `tests/qrcode.test.js` | QR version selection, finder patterns, SVG output |
| `tests/waitlist.test.js` | joining only when sold out, queue positions, duplicates (409), admin (403), seats offered automatically on cancel, first-fit, leaving (204/404), unconfirmed offer passes to the next person |
`tests/guests.test.js` | guest list is admin-only (401/403), 404 for unknown events, JOIN with users, SQL summary of confirmed/pending seats |
`tests/rateLimit.test.js` | failed logins are limited (429 + `Retry-After`), successful logins do not count, access returns after the window |
22 API tests written with the built-in `node:test` runner – no extra dependencies.
Every test file starts the real Express app on a random port with its own in-memory SQLite database,
so tests never touch `data/bookit.db` and can run in parallel.

| File | What it checks |
| --- | --- |
| `tests/auth.test.js` | register, duplicate email (409), validation (400), login without leaking which part was wrong, protected routes (401) |
| `tests/events.test.js` | public list with pagination and filters, admin-only writes (401/403), validation, 404, seat-count rules on edit, delete (204) |
| `tests/bookings.test.js` | seat holds, no overbooking, **10 parallel requests for 5 seats → exactly 5 succeed**, confirm, cancel, ownership (403), admin cannot book, booking expiry |