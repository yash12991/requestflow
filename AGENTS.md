<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project and collaboration

- RequestFlow is a learning assignment: guide the user through application implementation with concepts, file locations, expected behavior, and hints; wait for their code. Review and explain issues without automatically fixing application logic unless explicitly asked.
- Keep TypeScript strict and code clear, focused, consistently named, and maintainable. Apply SOLID, DRY, KISS, and YAGNI where appropriate; avoid unnecessary dependencies, abstractions, dead code, logs, and secrets.
- Add concise comments only when they explain non-obvious decisions, security considerations, or business rules. Remove outdated comments and placeholder TODOs before submission.
- Separate presentation, thin API handlers, authentication, Zod validation, services and authorization, centralized workflow rules, repositories, and Prisma/SQLite persistence. Keep business logic independent of HTTP objects.
- Enforce server-side validation, role and ownership checks, safe queries, atomic state transitions, secure sessions, CSRF protection, login rate limits, validated environment variables, safe logs, and structured errors as the relevant features are built. Never trust client-supplied identity, role, or initial status.
- Approved, rejected, and cancelled requests are terminal states. Cover workflows, authorization, ownership, validation, authentication, missing resources, concurrency, and the request lifecycle with meaningful Vitest tests.
- Run relevant quality checks and report their actual results. Eventually CI must check formatting, lint, types, tests, and production builds. Document architecture, setup, security, trade-offs, and limitations without claiming unverified production readiness.
- Use focused Conventional Commit messages. Review status and changes before committing; never commit or push without explicit user approval. Exclude secrets, local databases, and generated outputs; include lockfiles and migrations. After each completed feature suggest a commit message and files to stage.
- Explain how to test the user's implementations and ask relevant interview questions during reviews.
