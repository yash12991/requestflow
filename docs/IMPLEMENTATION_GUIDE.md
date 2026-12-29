# Implementation guide

## Read the code in this order

1. `prisma/schema.prisma` and `prisma/migrations/`: users, requests, sessions and foreign-key history.
2. `src/lib/workflow/request-workflow.ts`: all legal status transitions.
3. `src/lib/validations/request.ts`: inputs accepted by the server.
4. `src/repositories/request.repository.ts`: scoped reads and conditional updates.
5. `src/services/request.service.ts`: visibility, roles and transition orchestration.
6. `src/app/api/requests/`: thin HTTP adapters.
7. `src/lib/auth/`, `src/repositories/session.repository.ts`, and `src/services/auth.service.ts`: authentication and sessions.
8. `src/components/protected-page.tsx`, `workspace.tsx`, and `login-form.tsx`: pages and client interactions.
9. `tests/`: executable examples and isolated database tests.

## How the pieces work

A creator sends a title, description and optional category. Zod rejects privileged or unknown fields, then the service creates a DRAFT owned by the session user. The transition module allows only the five documented transitions. A creator's queries include their ID; a reviewer sees submitted, approved and rejected requests. All cancelled requests are hidden from reviewers because the database cannot tell whether a cancelled item was ever submitted.

The repository updates a status with a predicate containing the previously read status and, for creator operations, the owner ID. When two actions race, only one update can match that state. A zero-row update is a 409 conflict. Reviewer decisions also record the reviewer's ID and time. This is not an event history.

At login, the API validates and normalizes the email and checks the password with bcrypt. A dummy hash narrows timing differences for unknown users. A 32-byte random token is returned only to the server-side cookie helper; the database stores its SHA-256 hash. Each protected request hashes the cookie value and queries for an unexpired session and its current user role. Logout removes the session. Authentication and ownership are separate checks: a valid session is not permission to access another employee's request.

State-changing routes compare the Origin header with `APP_ORIGIN`. Login has a bounded in-memory limiter. This is local and single-process; it does not provide distributed protection and has targeted-lockout and restart limitations. JSON bodies are bounded, validated with Zod and rejected if malformed. `src/lib/api-response.ts` formats safe error and success envelopes.

The browser uses HTTP-only cookies rather than local storage. The interactive workspace calls API endpoints with `fetch` and `cache: no-store`. It reloads the affected view after actions rather than applying optimistic approval decisions. Server-rendered protected pages check authentication before rendering the interactive component. The API independently enforces access.

Vitest covers the complete state/role matrix, validation, security primitives and request-service behavior against an isolated temporary SQLite database. The integration fixture applies the checked-in SQL migrations directly to that temporary file. It does not reset the development database.

## Manual acceptance checks

1. Follow the README setup and sign in as each demo role.
2. As Employee One create a draft, submit it, and as Manager approve it. Confirm reviewer metadata.
3. Create another request and reject it as Manager; check terminal actions are unavailable.
4. Cancel a draft and a submitted request as the creator. Confirm the reviewer cannot see either.
5. Sign in as Employee Two and confirm Employee One's requests are not visible.
6. Exercise search, filters, pagination, narrow mobile width, keyboard focus, logout, and failed login.
7. Attempt a protected API call without a cookie and a mutation without the correct Origin.
8. Open the same submitted request in two sessions and attempt competing decisions; one must not silently overwrite the other.

## Interview questions

1. **Why separate routes and services?** Routes handle HTTP; services enforce rules independent of HTTP.
2. **Why a repository?** It centralizes database operations and keeps query details out of business orchestration.
3. **Why validate on the server?** Browser inputs and client-side validation are untrusted.
4. **Why strict Zod objects?** They reject unexpected fields such as client-supplied status or role.
5. **Why default to DRAFT?** New requests must start before review and the server controls that state.
6. **Why a state machine?** One list of legal transitions prevents inconsistent rules across endpoints.
7. **Why are terminal states terminal?** That is the documented interpretation of the assignment.
8. **Why use a conditional update?** It detects a competing transition instead of overwriting it.
9. **What does a zero update count mean?** The record no longer matches the expected status or owner; the service returns a conflict.
10. **Why 404 for private requests?** It avoids revealing whether another employee's resource exists.
11. **Why scope queries by creator?** The database filters private records before they reach the service.
12. **Why hide all cancelled requests from reviewers?** The schema lacks a reliable submission-history marker.
13. **Why not invent a timeline?** Historical events are not stored; only actual timestamps can be shown.
14. **Why bcrypt?** It is a deliberately expensive password hashing function with per-password salts.
15. **Why enforce bcrypt's byte limit?** Inputs beyond 72 UTF-8 bytes can otherwise be truncated.
16. **Why hash session tokens?** A database read does not directly reveal reusable bearer tokens.
17. **Why use random tokens?** Cryptographically secure random bytes make tokens hard to guess.
18. **Why HTTP-only cookies?** Browser JavaScript cannot directly read the session cookie.
19. **What does SameSite do?** It limits when browsers send cookies on cross-site requests; it is defense in depth.
20. **Why check Origin?** Cookie-authenticated mutations need protection against cross-site requests.
21. **Why a dummy bcrypt comparison?** It reduces timing differences between unknown and known accounts.
22. **Why is the limiter not production-grade?** It is in-memory, per-process and can be reset or targeted.
23. **Why query the current role on each session?** Role changes should not depend on stale client-supplied claims.
24. **Why no-store?** Sensitive responses should not be retained by browser or intermediary caches.
25. **Why use an isolated test database?** Integration tests can mutate data without touching real development records.
26. **Why preserve migrations?** Applied migrations are history; changing them can produce drift or checksum errors.
27. **What is a 409?** A conflict such as an invalid state transition or stale concurrent update.
28. **Why no optimistic approval UI?** A decision can lose a race, so the UI waits for the authoritative response.
29. **Why use server-only modules?** Database and session code must not be imported into browser bundles.
30. **What are the next security steps?** Distributed rate limiting, operational logging, security review and production deployment controls.
