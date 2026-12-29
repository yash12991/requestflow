# Build log

## Initial condition

The repository had authentication helpers and endpoints, Prisma models and two applied migrations. It did not have the request workflow, request APIs, application dashboard, or automated tests. No original PRD was found in the repository; the supplied assignment requirements were used. Seven pre-existing uncommitted authentication and environment changes were preserved.

## Checklist

- [x] Inspect repository and existing changes.
- [x] Review authentication and add prior-session rotation and production seed guard.
- [x] Centralize workflow and request validation.
- [x] Implement scoped, conditional request updates and API routes.
- [x] Build creator and reviewer workspaces.
- [x] Add Vitest coverage and CI configuration.
- [x] Document setup, architecture and limitations.
- [x] Run available verification and record blockers.
- [ ] Complete visual browser and assistive-technology review.
- [ ] Resolve or formally assess dependency advisories.

## Decisions and fixes

- Reviewer visibility excludes cancelled requests because submission history is not recorded; this avoids exposing drafts cancelled before submission.
- Updates use status and owner predicates to detect conflicting transitions. Reviewer decisions store reviewer ID and time.
- Fixed the Next.js Cache Components conflict with route runtime declarations; Node remains the default runtime. Dynamic API GET handlers wait for a request outside error handlers, and the dynamic detail page reads params within Suspense.
- Seed refuses production and preserves existing users. No development data was reset or seeded during implementation.
- Preserved the previous uncommitted changes, including origin validation, error handling, and dummy hash fixes.
- Kept SQLite and the bounded in-memory rate limiter; the latter is not distributed and is subject to restart and targeted-lockout limitations.

## Verification recorded during implementation

- Vitest: 65 tests passed across workflow, validation, authentication primitives and isolated SQLite integration tests. The temporary integration database is created from checked-in migration SQL, not the development database.
- Local HTTP acceptance against an isolated temporary database: anonymous access denied, creator and reviewer login, draft creation and visibility, submission, approval, terminal-state rejection, logout invalidation and foreign-origin rejection passed. No browser automation was used.
- Reseeding the isolated database with a different demo password kept all three existing roles and hashes unchanged.
- A clean temporary copy passed `npm ci`, Prisma client generation, 65 tests, and `npx next build --webpack`.
- `npx next build --webpack` passed in the project. The default `npm run build` was blocked by sandbox port restrictions (EPERM), then passed when allowed access to Turbopack's local worker port.
- Prisma validation and migration status passed; the existing development database was not changed.
- `npm audit` reported four high-severity entries in Prisma's dependency tree, with a suggested major Prisma upgrade. No forced audit fix or major upgrade was performed.
- Browser screenshots, mobile visual inspection, and assistive-technology tests were not available and are not claimed as complete.

## Files and phases

Added workflow and validation modules, request repository and service, request API handlers, protected pages and responsive client components, a reusable UI button, Vitest configuration and tests, CI workflow, README, and implementation guide. Updated login session rotation, demo seed protection, metadata and styling. No commits or pushes were made.
