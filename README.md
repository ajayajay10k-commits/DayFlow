# DayFlow

DayFlow is a responsive full-stack daily habit tracker built with React, Vite, Express, MySQL, and Prisma.

## Features

- Dashboard with live daily progress, completed habits, pending habits, and streak data
- Habit CRUD, categories, icons, schedules, descriptions, search, filtering, and sorting
- Sub-habit creation, editing, deletion, and completion
- Date-based habit and sub-habit completion history
- Monthly calendar with selected-date progress
- Analytics for overall and weekly completion
- Light and dark themes
- User profile and notification preferences
- JWT authentication with bcrypt password hashing
- Protected Express APIs and per-user data isolation

## Project Structure

```text
DayFlow/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── prisma/schema.prisma
│   ├── routes/
│   ├── .env.example
│   └── server.js
└── README.md
```

## Local Setup

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

The local `frontend/.env` sets `VITE_API_URL=http://localhost:5000/api` and `VITE_GOOGLE_CLIENT_ID` to the project's Google OAuth Web client ID. Without `VITE_API_URL`, the interface uses isolated browser local storage.

The Google sign-in button stays disabled until the backend is reachable, its database connection works, and the same Google client ID is configured in `backend/.env`.

### Backend

```powershell
cd backend
npm install
npm run prisma:generate
npm run prisma:deploy
npm run dev
```

The API runs at `http://localhost:5000`.

Create a local or hosted MySQL database and set `DATABASE_URL` using this format:

```text
mysql://USER:PASSWORD@HOST:3306/DATABASE
```

Generate a strong JWT secret rather than using the example value. The local setup can generate one with:

```powershell
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
[BitConverter]::ToString($bytes).Replace("-", "").ToLowerInvariant()
```

Set `FRONTEND_URL` to the frontend origin, such as `http://localhost:5173`.

Google sign-in sends an ID token to the backend for verification. Set `GOOGLE_CLIENT_ID` to the same Web client ID used by `VITE_GOOGLE_CLIENT_ID`. In Google Cloud Console, configure the OAuth consent screen and allow `http://localhost:5173` (and each deployed frontend origin) as an authorized JavaScript origin. The DayFlow login screen uses Google-only authentication. The password API endpoints remain available for existing integrations and data preservation.

For the AI Habit Coach, set `GEMINI_API_KEY` on the backend. `GEMINI_MODEL` may be set to an eligible free-tier model and defaults to `gemini-2.5-flash`. `GEMINI_RATE_LIMIT` controls the per-user hourly request limit and defaults to 10. `GEMINI_TIMEOUT_MS` controls the upstream request timeout and defaults to 15000. Keep the API key server-side.

### Free backend startup

The backend is configured to use a free Render web service. Free services sleep after 15 minutes without traffic and may take about a minute to wake. DayFlow probes the lightweight live endpoint, waits on the API's database readiness response, and keeps normal requests open long enough for this free cold start. No paid keep-alive service is used. Set `PRISMA_CONNECTION_LIMIT` to the database provider's per-service connection budget; the Render blueprint uses 3 by default.

Do not use the example placeholder values as real credentials. Local `.env` files are ignored by Git.

### Database Migrations

The repository includes an initial migration. For an existing database with this migration already applied, do not create another initial migration. Use the deploy command to apply committed migrations:

```powershell
cd backend
npm run prisma:deploy
```

For a new development database, use `npm run prisma:migrate -- --name <description>` only when you intentionally change the Prisma schema. Never run `prisma migrate reset` against data you need to preserve.

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/google/status` | Check whether Google sign-in is ready |
| POST | `/api/auth/google` | Verify a Google ID token and sign in |
| GET | `/api/auth/me` | Get the current user |
| PUT | `/api/auth/me` | Update the current user's name or email |
| GET | `/api/habits` | List current-user habits |
| POST | `/api/habits` | Create a habit |
| GET | `/api/habits/:id` | Get a habit |
| PUT | `/api/habits/:id` | Update a habit |
| DELETE | `/api/habits/:id` | Delete a habit |
| POST | `/api/habits/:habitId/subhabits` | Create a sub-habit |
| PUT | `/api/subhabits/:id` | Update a sub-habit |
| DELETE | `/api/subhabits/:id` | Delete a sub-habit |
| GET | `/api/completions` | Get completion history |
| POST | `/api/completions` | Create or update a completion |
| PUT | `/api/completions/:id` | Update a completion |
| DELETE | `/api/completions/:id` | Delete a completion |
| GET | `/api/analytics/summary` | Get summary analytics |
| GET | `/api/analytics/weekly` | Get weekly analytics |
| GET | `/api/analytics/monthly` | Get monthly analytics |
| POST | `/api/ai/chat` | Send a prompt to the secure Gemini habit coach |
| GET | `/api/settings` | Get settings |
| PUT | `/api/settings` | Update settings |

Protected endpoints require `Authorization: Bearer <JWT>`.

## Database and Dates

Prisma stores completion dates as MySQL `DATE` values. API date strings use `YYYY-MM-DD` and represent the user's local calendar date. Avoid converting these date-only values through browser timezone offsets.

Run migrations after changing `schema.prisma`:

```powershell
cd backend
npm run prisma:migrate
npm run prisma:generate
```

For an existing production database with committed migrations:

```powershell
npm run prisma:deploy
```

## Vercel and Render Deployment

### Frontend on Vercel

1. Import the GitHub repository.
2. Set the Vercel root directory to `frontend`.
3. Set `VITE_API_URL` to `https://dayflow-1-pcpr.onrender.com/api`.
4. Set `VITE_GOOGLE_CLIENT_ID` to the Google Web client ID configured in Render's `GOOGLE_CLIENT_ID`.
5. Deploy with the Vite build command `npm run build`.

### Backend on Render

1. Create a Render Web Service from the GitHub repository.
2. Set the root directory to `backend`.
3. Use the checked-in `render.yaml`; it runs `npm ci && npm run prisma:generate` for builds and `npm start` to start the API.
4. Configure `DATABASE_URL` (`mysql://USER:PASSWORD@HOST:3306/DATABASE`), `JWT_SECRET` (at least 32 random bytes), and `GOOGLE_CLIENT_ID` in Render. Render supplies `PORT`; `FRONTEND_URL` is set in `render.yaml` to `https://frontend-nine-peach-29hcyyc19z.vercel.app`.
5. Before migrating, verify in the Render dashboard that `DATABASE_URL` points to the intended production MySQL database. In the backend shell, run `npx prisma migrate status`; only after confirming the target and pending migration, apply the existing committed migration with `npm run prisma:deploy`. This does not reset or delete data.

Render free services may sleep when idle. Hosted MySQL availability and limits vary by provider.

The application logs structured Prisma error details (including model/table metadata for P2021) to Render without returning them to clients. If `migrate status` says the database is up to date but a P2021 persists, inspect the logged table name and production `_prisma_migrations` history before taking further action; do not reset the database or create a replacement migration blindly.

## Verification

```powershell
cd frontend
npm run build

cd ../backend
$env:DATABASE_URL="mysql://USER:PASSWORD@HOST:3306/DATABASE"
npm run prisma:generate
npm start
```

Database-backed registration, login, migrations, and CRUD verification require a reachable MySQL instance and real credentials.
