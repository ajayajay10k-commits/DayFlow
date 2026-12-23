# DayFlow engineering review

## Scope and architecture

The active application uses React 19, Vite 7 and React Router in `frontend`, with an Express 5 API, Prisma 6 and MySQL in `backend`. Capacitor provides an Android wrapper. Vercel and Render configuration support web deployment. The homepage is rendered during the build and hydrated in the browser. Application pages load on demand. The backup directory is a historical snapshot.

This review covered the build entry points, runtime loading, date scheduling, selected backend completion and startup behavior, and existing tests. A comprehensive source review and cybersecurity assessment remain incomplete.

## Findings and changes

| Severity | Finding | Cause and disposition |
| --- | --- | --- |
| Medium | Homepage loaded application code and styles up front | The entry point imported the runtime eagerly. Restored lazy loading while retaining the existing error boundary. |
| Medium | Streaks could omit a day across spring daylight saving transitions | Local noon timestamps were divided by a fixed day length. Calendar day counting now uses UTC date keys. Added a regression test. |
| Low | Public-page build could trigger a browser launch | Vite development settings were inherited by the build-time server. Disabled browser opening for that server only. |

No framework migration was needed. Existing application behavior and deployment configuration were retained.

## Measurements

The initial production JavaScript entry was 313.48 kB (101.02 kB gzip) before changes and 269.69 kB (85.99 kB gzip) afterward. Runtime JavaScript moved to a separate 44.05 kB chunk (15.85 kB gzip). Initial CSS decreased from 74.18 kB to 12.16 kB, with 62.11 kB of runtime CSS separate. These are build output sizes, not browser transfer or rendering measurements.

## Verification and remaining work

The production frontend build passed. All 21 frontend tests passed. Seven selected backend tests passed and one dedicated MySQL concurrency test was skipped. No live database integration, browser accessibility or responsive checks, Lighthouse measurements, or full security assessment were performed. No type-checking or lint scripts are configured.

## Maintenance

Run the frontend Node tests and production build in CI. Run backend integration tests against a dedicated disposable MySQL database. Measure real browser loading and interaction metrics across viewport sizes before making further performance claims. Keep migrations versioned and validate deployment against the intended database.
