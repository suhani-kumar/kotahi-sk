# Kotahi Author Dashboard

Web app for a single author to create, edit and browse research submissions.
Hack4Impact tech lead take-home, judged as a finished product.

## Stack

Vite + React, TypeScript (strict), Tailwind, shadcn/ui, React Router, TanStack Query,
React Hook Form + Zod, Express, Drizzle + SQLite, Vitest.

Check installed versions in `package.json` before writing setup or config code.
Don't rely on patterns from older major versions.

## Commands

- `npm run dev`: start the client (5173) and API (3001) together
- `npm run lint` / `npm run typecheck` / `npm test`: must all pass before a commit
- `npm run db:generate` then `npm run db:migrate`: apply schema changes

## Structure

- `src/pages/`: one component per route, kept thin
- `src/components/`: shared UI (`ui/` holds shadcn components)
- `src/features/submissions/`: submission components and data hooks
- `server/`: Express routes; `server/db/` holds the schema and client
- `shared/`: Zod schemas and types used by both client and server

## In scope

- Dashboard: paginated table, title search, status filter, last-updated filter
- Create/edit form: research object type, title, co-authors, DOI suffix, abstract
- Data persists in SQLite
- Other sidebar links go to placeholder pages showing only the page name
- Search past co-authors when adding a person to a submission

## Out of scope: do not build

- Authentication, multiple users, or any role besides author
- The Reviewer Status card (GitHub issues only)
- Deployment or responsive layouts

If a task seems to need something out of scope, stop and ask.

## Domain rules

- Statuses: Unsubmitted, Submitted, Under Review, Revise, Published.
- Manuscript number is derived, not stored: `KT-` + (1000 + id).
- Drafts can be incomplete. Submitting requires type, title, DOI suffix and an abstract of 20-2000 characters. Co-authors are optional, but each one added needs a first name, last name and valid email.
- DOI suffix: trimmed, lowercased, blank stored as null, unique across submissions. The `10.35884/` prefix is fixed.
- "Save as draft" exists only while Unsubmitted, enforced by the API too.
- Later edits need full validation and keep the status, except Revise, which becomes Submitted.
- Save a submission and its co-authors in one transaction, and always update `updated_at`.

## Decisions

- No "Save as draft" after submitting, so a submitted paper can't become incomplete.
- Manuscript number is derived from the id, so there's nothing to keep in sync.
- Co-authors are optional, because the design doesn't mark them as required.
- Return 409 Conflict with INVALID_STATUS if there is an attempt to save a draft on a manuscript that is already submitted. The backend enforces this restriction even when the button is hidden in the UI, preventing invalid updates from stale tabs or direct API requests. Duplicate DOI conflicts use the separate error code DOI_TAKEN.
- Statuses and research object types are stored in lookup tables rather than hardcoded constants to centralize reference data, enforce valid values through foreign key constraints, and allow future additions or modifications without changing database schemas or duplicating values across the application.
- The author's name comes from a one-row `profile` table, so it isn't hardcoded in the UI. Submissions don't link to it, because the app has one author.
- Co-authors are copied into each submission, not shared, so changing someone's details later doesn't alter older papers.
- Co-author search isn't in the Figma. I added it so authors don't retype people they've worked with.
- Use `#3A7D26` instead of the Figma green wherever white text sits on it, for contrast.

## Conventions

- One Zod schema per form, used on both client and server. Never trust the client.
- Search, filters and page number live in the URL. Filtering happens in the database.
- Every data view handles loading, empty, no-results and error states.
- Forms: inline errors, disabled submit while saving, no lost input on failure.
- Accessible by default: real labels, keyboard support, visible focus.
- No `any`. No new dependency without asking.
- Comments explain why, not what. No abstractions with a single use.

## Who does what

- Claude drafts the schemas in `shared/`. I review them line by line and write the tests for `shared/submission.ts` myself.

## Workflow

- Never commit or push. Leave changes uncommitted and suggest a commit message. I review the diff and do both myself.
- Propose a plan before any change touching more than two files.
- One feature per branch, with small commits.
- Change only what the task needs. No drive-by refactors.
- Done means: checks pass, edge cases tested, and the change was tried in the browser.

## Lessons

Add a rule here when the same mistake happens twice.
