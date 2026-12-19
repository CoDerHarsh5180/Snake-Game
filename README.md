# Snake

A customizable snake game. Two npm workspaces:

- `web/`: the Next.js app (game, design system, screens).
- `server/`: the Express + Postgres backend.

The full plan is in [`docs/PLAN.md`](docs/PLAN.md).

## Getting started

```
npm install
npm run dev        # web on http://localhost:3000, server on http://localhost:4000
```

The game works without the server (guest play is local). The server needs Postgres and `server/.env`.

## Local Postgres (Windows, one time)

1. Install PostgreSQL from https://www.postgresql.org/download/windows/ (or `winget install PostgreSQL.PostgreSQL.17`).
   Keep port 5432 and choose a password for the `postgres` superuser.
2. Open **SQL Shell (psql)**, press Enter at the Server / Database / Port / Username questions, type the
   `postgres` password, then create an app user and a database (pick your own password instead of `CHANGE_ME`):

   ```sql
   CREATE ROLE snake LOGIN PASSWORD 'CHANGE_ME';
   CREATE DATABASE snake_dev OWNER snake;
   ```

3. Copy `server/.env.example` to `server/.env` and put the same password in `DATABASE_URL`.

4. Check it:

   ```
   npm run migrate     # runs new files in server/migrations
   npm test            # web tests, then the server test
   ```

   and open http://localhost:4000/health while `npm run dev` runs: it should say `"db":"up"`.

## Scripts (from the repo root)

| Script | Does |
|---|---|
| `npm run dev` | Web and server together (`dev:web` / `dev:server` for one) |
| `npm run build` | Next.js build |
| `npm run lint` | ESLint for web, typecheck for server |
| `npm test` | Vitest for web, then Vitest + Supertest for the server |
| `npm run migrate` | Run new SQL files in `server/migrations` |
