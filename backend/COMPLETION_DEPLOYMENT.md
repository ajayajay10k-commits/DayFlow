# Completion deployment

The repository uses MySQL. The Prisma provider, migration lock and SQL migrations specify MySQL. Confirm the production engine before deploying. PostgreSQL requires a separately planned migration and a different locking query.

## Before deployment

1. Back up the production database using its provider's backup process.
2. Provision a separate MySQL test database and apply the existing migrations with `npm run prisma:deploy` from `backend`, using its DATABASE_URL.
3. Set DAYFLOW_TEST_DATABASE_URL to the test database and run `node --test completionService.test.js` from `backend`. The test creates and removes its own test user and associated records. Never point it at production.
4. Run `npx prisma migrate status` against the intended production database from a trusted deployment environment. Review pending migrations and schema drift before proceeding. This change adds no migrations.
5. Determine the database connection limit from your provider. Budget connections across all service instances, workers and overlapping deployments. Set PRISMA_CONNECTION_LIMIT on the Render web service to the per-instance budget. An existing connection_limit in DATABASE_URL takes precedence.

## Render

1. Keep the existing backend root directory and build command from render.yaml. Ensure DATABASE_URL points to the confirmed MySQL database and required environment variables are configured.
2. Deploy the reviewed commit. The build runs npm ci, generates Prisma Client and applies pending migrations. Check build and startup logs.
3. Check GET /api/health for a connected database.
4. In staging, send concurrent completion requests for the same habit and date, including different subhabits. Verify the resulting history and parent state.
5. Monitor completion_committed and api_request_error events, transactionMs, lockMs, retryCount and database connection usage. Investigate P1017 or P2028 with database and service metrics.
6. If the release fails, redeploy the previous application revision. No schema changes are included in this release.

## Limitations

Production connection limits and the deployed schema have not been verified from this workspace. Connection interruptions can leave the commit outcome uncertain. The client rereads the habit after a failed request. If that read also fails, refresh when connectivity returns.
