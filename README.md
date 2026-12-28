# Kotahi Author Dashboard

A web app where an author can create, edit and browse their research submissions.

## Run locally

Requires Node 22 or later.

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:5173. The API runs on port 3001.

`db:migrate` creates the database in `local.db`. `db:seed` adds 18 sample
submissions and is optional. It won't run if submissions already exist, so to
start over, stop the app, delete `local.db` and run both again.

## Checks

```bash
npm run lint
npm run typecheck
npm test
```

## Structure

- `src/`: React frontend
- `server/`: Express API and SQLite database
- `shared/`: validation rules and types used by both

## Beyond the design

- **Darker green:** the Figma green has about 2.8:1 contrast with white text, below the 4.5:1 WCAG AA minimum. I used `#3A7D26` (about 5:1) so the sidebar, buttons and tags are readable.
- **Errors as you go:** each error appears below its field when you leave it, so you don't find out only at the end.
- **Work is never lost:** a failed save keeps what you typed, and leaving with unsaved changes asks first.
- **Co-author search:** reuse people from past papers instead of retyping them.
- **Ready to submit checklist:** shows what's missing and jumps to it.