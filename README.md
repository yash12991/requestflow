# RequestFlow

RequestFlow is a local internal request and approval application. Employees create and submit requests; reviewers approve or reject submitted work. Creators can cancel eligible requests and can only access their own records. This is a self-contained hiring assignment, not a claim of production readiness.

## Features

- Separate creator and reviewer workspaces, protected on the server.
- Draft creation, submission, cancellation, approval and rejection.
- Search, category and status filters, pagination, and role-scoped details.
- HTTP-only database-backed sessions, origin checks and bounded local login rate limiting.
- Zod validation, structured API errors and conditional status updates.
- Responsive request list, dashboard, detail and login screens.

## Stack and architecture

Next.js App Router, React, TypeScript, Tailwind CSS, a reusable shadcn-style button, Prisma 7, SQLite, Zod, bcryptjs and Vitest. Pages and components call route handlers; handlers validate input and delegate to services; services enforce authorization and workflow; repositories perform Prisma queries. `src/lib/workflow` contains the transition policy. See [implementation guide](docs/IMPLEMENTATION_GUIDE.md) for a reading order.

```text
prisma/             schema, migrations, demo seed
src/app/            pages and API route handlers
src/components/     interactive UI and reusable button
src/lib/            authentication, validation, workflow and shared helpers
src/repositories/   database queries
src/services/       business rules
src/types/          shared types
tests/              workflow, security and isolated SQLite tests
```

`User` owns created and reviewed requests and sessions. `Request` records category, state, creator, optional reviewer and timestamps. `Session` stores a unique token hash and expiry. Request foreign keys restrict user deletion; sessions cascade when their user is deleted.

## Workflow and permissions

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SUBMITTED: Creator
  DRAFT --> CANCELLED: Creator
  SUBMITTED --> CANCELLED: Creator
  SUBMITTED --> APPROVED: Reviewer
  SUBMITTED --> REJECTED: Reviewer
```

APPROVED, REJECTED and CANCELLED are terminal. The original PRD was not present in the repository; cancellation follows the supplied assignment interpretation above.

| Action                                | Creator | Reviewer       |
| ------------------------------------- | ------- | -------------- |
| Create draft                          | Yes     | No             |
| View own requests                     | Yes     | Not applicable |
| Submit or cancel own eligible request | Yes     | No             |
| View submitted and reviewed requests  | Own     | Yes            |
| Approve or reject submitted request   | No      | Yes            |

Reviewers cannot see drafts or **any cancelled requests**. The schema does not record whether a cancelled request had previously been submitted, so excluding all cancelled requests avoids exposing private drafts. There is no invented audit timeline.

## Local setup

Prerequisites: Node.js 24 LTS, npm, and a supported local environment for `better-sqlite3`. No external database or service is needed.

```bash
npm ci
cp .env.example .env
```

Edit `.env`: keep `DATABASE_URL="file:./dev.db"`, set `APP_ORIGIN` to the exact browser origin (default `http://localhost:3000`, without a trailing slash), and set `DEMO_PASSWORD="RequestFlow@123"` for local evaluation. Do not commit `.env`.

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open `http://localhost:3000`. Seed is disabled when `NODE_ENV=production`; it creates missing demo users with independently salted hashes and does not overwrite existing users. If an existing demo user has a different password, the seed intentionally leaves it unchanged.

| Local demo   | Email                 | Role     |
| ------------ | --------------------- | -------- |
| Employee One | employee@example.com  | CREATOR  |
| Employee Two | employee2@example.com | CREATOR  |
| Manager      | manager@example.com   | REVIEWER |

The local demonstration password is `RequestFlow@123` only if it was supplied via `DEMO_PASSWORD` when these users were first created. These credentials are for local evaluation only.

## API

All responses use `{ "success": true, "data": ... }` or `{ "success": false, "error": { "code": "...", "message": "..." } }`. Authenticated responses use `Cache-Control: no-store`. Mutations require an exact `Origin` matching `APP_ORIGIN`.

| Method and path                   | Description                                                                        |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `POST /api/auth/login`            | Validate credentials and set session cookie.                                       |
| `POST /api/auth/logout`           | Invalidate session and clear cookie.                                               |
| `GET /api/auth/me`                | Return authenticated user.                                                         |
| `GET /api/requests`               | Role-scoped list; `page`, `pageSize`, `status`, `category`, `search` are optional. |
| `POST /api/requests`              | Creator creates a draft with `title`, `description`, optional `category`.          |
| `GET /api/requests/[id]`          | Retrieve a visible request.                                                        |
| `PATCH /api/requests/[id]/status` | Transition with `{ "status": "SUBMITTED" }`, for example.                          |

Errors include 400 invalid data, 401 unauthenticated, 403 forbidden, 404 missing or private, 409 invalid transition or concurrent conflict, 413 too large, 415 wrong content type, 429 throttled, and 500 unexpected failure.

## Security and concurrency

Passwords use bcrypt with cost 12 and a 72-byte input limit at login. Session tokens contain 256 random bits; only SHA-256 token hashes are stored in SQLite. Cookies are HTTP-only, `SameSite=Lax`, secure in production and expire after seven days. Server-side session lookup checks expiration and current user role. An exact origin check protects state-changing API requests. Login uses a bounded in-memory email limiter and a dummy hash for nonexistent users.

A status update uses the expected previous state and, for creators, ownership in the database `updateMany` predicate. If another transition wins first, the operation returns 409. This avoids silent overwrites; it does not provide a full audit trail.

The rate limiter is local to one process, is cleared on restart, does not coordinate multiple instances, and can permit targeted account lockouts. SQLite and the local limiter are intentional assignment trade-offs. Login timing is only reduced, not guaranteed constant. Configure HTTPS and real operational controls before deployment.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run format:check
npm test
npm run build
npx prisma validate
npx prisma migrate status
```

Integration tests apply the checked-in migration SQL to a temporary SQLite database and remove it afterward. They never reset the development database. GitHub Actions generates the client and runs quality checks on Node 24. If Turbopack cannot bind its internal worker port in a restricted environment, `npx next build --webpack` is a useful additional build check; it is not a substitute for confirming the default build in the target environment.

## Known limitations and next steps

- No stored historical audit log, password reset, MFA or production identity provider.
- All cancelled requests are hidden from reviewers, as explained above.
- No browser-level automated suite or captured screenshots yet; perform the manual acceptance checks in the implementation guide.
- Current npm audit reports high-severity advisories in Prisma's dependency tree; review applicability and compatible updates before deployment.
- Visual accessibility and responsive layouts require further browser and assistive-technology testing.
- Further API, concurrency and security integration coverage is advisable; no unmeasured coverage percentage is claimed.
