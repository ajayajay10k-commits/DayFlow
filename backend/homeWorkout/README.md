# Home Workout

The module is available from the existing DayFlow navigation. Workout plans and
exercises are seeded from `backend/data/home-workout-catalog.json` on first use.
The database stores the catalog, individual workout workspaces, completed sessions,
and weight records. Catalog changes made through the administrator interface are
stored in the database.

## Deployment

This repository currently uses MySQL. The Home Workout migration is additive and
does not change the database engine. Before deploying, verify the intended database
and take a backup. From the backend directory, run:

```sh
npm run prisma:generate
npm run prisma:deploy
```

Deploy the matching backend and frontend together. The migration has not been
applied to a live database by the implementation work. The existing deployment
pipeline may already run pending migrations.

## Local checks

From the repository root, run:

```sh
node --test frontend/src/homeWorkout/logic.test.js
npm --prefix frontend run build
node --check backend/homeWorkout/routes.js
```

The guest workspace uses the current browser tab's session storage. Signed-in
workspaces use the backend and require the migration. Reminders run while the
module is open and browser notifications are enabled.
