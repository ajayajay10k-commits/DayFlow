# Dayflow — Daily Habit Tracker

Dayflow is a responsive, full-stack habit tracker. It lets each person create a private account, build a daily routine, record completions, and review weekly and monthly progress.

## Features

- Email and password registration, sign-in, and sign-out
- Password hashing and an HTTP-only, signed session cookie
- Personal dashboard with daily completion and streak summaries
- Create, edit, filter, search, complete, and delete habits
- Six habit categories: physical health, mental wellness, memory improvement, learning and education, fitness, and personal development
- Weekly completion chart and monthly calendar and analytics
- Responsive layouts, keyboard focus indicators, and accessible labels
- SQLite storage through Prisma and the libSQL driver adapter
- Input validation, per-account authorization, rate-limited sign-in, security headers, and centralized API errors

## Technology

- **Client:** React, Vite, React Router, Recharts, Lucide React
- **API:** Node.js, Express, REST, JavaScript ES modules
- **Database:** SQLite, Prisma ORM
- **Checks:** Vitest, React Testing Library, Supertest

## Project layout

```text
DayFlow/
├── client/                 # React pages, components, styles, and UI tests
├── server/
│   ├── prisma/              # Database schema and checked-in migrations
│   ├── src/                 # Express app, REST routes, validation, and data helpers
│   └── prisma7.config.ts    # Prisma CLI database configuration
├── package.json             # Commands that run the client and API together
└── README.md
```

## Run on Windows

Use a PowerShell terminal opened in this folder.

1. Install root tools, then client and server packages:

   ```powershell
   npm install
   npm --prefix client install
   npm --prefix server install
   ```

2. Create a private server environment file and add a random session secret:

   ```powershell
   Copy-Item server/.env.example server/.env
   $secret = node -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('base64url'))"
   $envText = Get-Content server/.env -Raw
   $envText = $envText.Replace('replace-with-a-random-secret-at-least-32-characters-long', $secret)
   Set-Content server/.env -Value $envText -NoNewline
   ```

3. Apply the checked-in database migration:

   ```powershell
   npm run db:migrate
   ```

4. Start the API and frontend together:

   ```powershell
   npm run dev
   ```

   Open the Vite address shown in the terminal (normally `http://localhost:5173`). The frontend proxies `/api` requests to the Express API on port 4000.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the API and web client |
| `npm start` | Apply pending migrations and start the production server |
| `npm run build` | Create the production client bundle |
| `npm test` | Run API integration tests and UI tests |
| `npm run lint` | Check client and server source |
| `npm run db:migrate` | Create/apply a Prisma development migration |
| `npm run db:studio` | Open Prisma Studio to inspect local data |

## API outline

All application endpoints are under `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/auth/register` | Create an account and sign in |
| `POST` | `/auth/login` | Sign in |
| `POST` | `/auth/logout` | Clear the session cookie |
| `GET` | `/auth/me` | Restore the current account |
| `GET`, `POST` | `/habits` | List or create the signed-in user's habits |
| `PATCH`, `DELETE` | `/habits/:habitId` | Edit or delete an owned habit |
| `PUT` | `/habits/:habitId/completions/:date` | Set or remove a completion for an ISO date |
| `GET` | `/dashboard?date=YYYY-MM-DD` | Daily totals, streaks, habits, and weekly chart data |
| `GET` | `/analytics/month?month=YYYY-MM` | Daily completion totals for a calendar month |

## Data and privacy notes

Passwords are stored as bcrypt hashes. The session token is an HTTP-only, same-site cookie and is signed with `JWT_SECRET`; the raw token is not exposed to client JavaScript. Every habit and completion query is scoped to the authenticated account. The local `.env` file and SQLite files are ignored by Git. Production must use HTTPS and a unique secret from the hosting provider's secret manager.

SQLite is a good local database for learning and a small single-instance app. For multi-instance production hosting, plan a database migration to a managed server database and review the host's persistence/backup behavior before deployment.

## Hosting preparation

The production server serves the built client and API from one process. Choose a host that provides a persistent disk or volume, then configure its mount path and set `DATABASE_URL` to a SQLite file on that mount (for example, `file:/data/dayflow.db`). Set `JWT_SECRET` to a unique random secret, `NODE_ENV=production`, and use the host-provided `PORT`. The `npm start` command applies outstanding Prisma migrations before the server starts. Keep this as a single application instance while using SQLite; a local SQLite file cannot safely be shared by scaled app instances.

### Render free demo

The `render.yaml` file describes a Render Free web service. This demo stores SQLite on Render's ephemeral filesystem, so accounts, habits, and completion history can be lost after a restart, redeploy, or free-service spin-down. Do not use this setup for health information you need to keep. For persistent use, deploy with a persistent disk on a paid plan or move the database to a managed persistent service.
