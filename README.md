# Kotahi Author Dashboard

A web app where an author can create, edit and browse their research submissions.

## Tech Stack

- **Frontend:** React + TypeScript + Vite, Tailwind CSS, shadcn/ui
- **Data and forms:** TanStack Query, React Hook Form, Zod
- **Backend:** Node + Express
- **Database:** SQLite + Drizzle ORM
- **Tests:** Vitest + Testing Library

## Setup

Requires Node 22 or later.

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:5173. The API runs on port 3001.

`db:migrate` creates the database in `local.db`. `db:seed` adds 18 sample submissions and is optional. It won't run if submissions already exist, so to start over, stop the app, delete `local.db` and run both again.

## Project Structure

```
kotahi-sk/
├── src/                 # React frontend
│   ├── components/      # Shared layout and UI components
│   ├── features/        # Submissions table, filters and form
│   ├── lib/             # API client and helpers
│   └── pages/           # One file per page
├── server/              # Express API
│   ├── db/              # Database schema, connection and seed data
│   └── submissions/     # Submission routes and queries
├── shared/              # Validation rules and types used by both
└── drizzle/             # Database migrations
```

## Checks

- `npm run lint`: Runs lint checks.
- `npm run typecheck`: Checks TypeScript types.
- `npm test`: Runs all tests.
- `npm run build`: Checks that the app builds for production.
- `npm run format`: Formats the code with Prettier.

## Beyond the design

- **Darker green:** the Figma green has about 2.8:1 contrast with white text, below the 4.5:1 WCAG AA minimum. I used `#3A7D26` (about 5:1) so the sidebar, buttons and tags are readable.
- **Errors as you go:** each error appears below its field when you leave it, so you don't find out only at the end.
- **Work is never lost:** a failed save keeps what you typed, and leaving with unsaved changes asks first.
- **Co-author search:** reuse people from past papers instead of retyping them.
- **Ready to submit checklist:** shows what's missing and jumps to it.
