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

Google sign-in sends an ID token to the backend for verification. Set `GOOGLE_CLIENT_ID` to the same Web client ID used by `VITE_GOOGLE_CLIENT_ID`. In Google Cloud Console, configure the OAuth consent screen and allow `http://localhost:5173` (and each deployed frontend origin) as an authorized JavaScript origin. This flow does not use a client secret. Accounts that already have a DayFlow password are not automatically linked by matching email; users should sign in with their existing password.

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
3. Set `VITE_API_URL` to `https://YOUR-BACKEND.onrender.com/api` and `VITE_GOOGLE_CLIENT_ID` to the Google Web client ID.
4. Deploy with the Vite build command `npm run build`.

### Backend on Render

1. Create a Render Web Service from the GitHub repository.
2. Set the root directory to `backend`.
3. Set build command to `npm ci && npm run prisma:generate`.
4. Set start command to `npm start`.
5. Add `DATABASE_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `PORT`, and `FRONTEND_URL`.
6. Set `FRONTEND_URL` to the final Vercel origin.
7. Configure a pre-deploy step to run `npm run prisma:deploy` after database setup.

Render free services may sleep when idle. Hosted MySQL availability and limits vary by provider.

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
