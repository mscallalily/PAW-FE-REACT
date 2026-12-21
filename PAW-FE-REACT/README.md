# Pawssible

## Existing prototype

The React/Vite application preserves the Pawssible prototype and its visual identity. The prototype's current portal interactions are still in-memory examples; they are not yet wired to the API. Do not enter real customer or pet information in those screens.

## Local API foundation

The repository now includes a dependency-free Node API backed by SQLite. It requires Node 22.13 or newer with `node:sqlite` available (the repository's current environment uses Node 26).

1. In one terminal, run `pnpm api`.
2. In another terminal, run `pnpm dev`.
3. Open the Vite preview. API requests under `/api` are proxied to port 8787.
4. Run `pnpm test:api` to exercise the local API workflows.

The API stores its local database at `server/pawssible.sqlite3` unless `PAWSSIBLE_DB` is set. The database is ignored by Git. The web app provides provider business registration and separate provider/admin sign-in screens. New provider applications remain hidden until approved. Admin accounts are provisioned by an authorized operator; there is no public admin registration.

## Deployment configuration

Use `server/.env.example` as the environment variable reference. Set a unique high-entropy `PAWSSIBLE_SECRET`, `PAWSSIBLE_ENV=production`, a persistent database path, and bind the API to the hosting platform's port. Configure `PAWSSIBLE_API_URL` for the frontend build when the API is hosted separately. Use HTTPS and a managed persistent volume/database in production.

Email delivery, verification/reset links, secure document/photo storage, and production account provisioning require a selected service and deployment credentials. They are not configured here. The API foundation is not a production launch by itself.
