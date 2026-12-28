# Kotahi Author Dashboard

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
