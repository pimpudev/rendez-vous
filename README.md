# Rendez-Vous

Site vitrine pour des cours de français en ligne, avec une landing page moderne, responsive et bilingue.

## Démarrage

```bash
npm install
npm run dev
```

Ensuite, ouvrez http://localhost:3000 dans votre navigateur.

## Production

Before starting Next.js:

1. Set `BETTER_AUTH_URL=https://your-domain.example` with no trailing path.
2. Set `BETTER_AUTH_SECRET` to a unique random value of at least 32 characters.
3. Set `ADMIN_LOGIN_EMAIL` to the exact normalized email created by `npm run db:create-admin`.
4. Keep PostgreSQL bound to `127.0.0.1` or an isolated private network.
5. Terminate TLS at Nginx, Caddy, or another trusted reverse proxy and redirect HTTP to HTTPS.
6. Configure the proxy to strip untrusted `Forwarded`, `X-Forwarded-For`, and `X-Real-IP` headers, then set its own trusted values.
7. Create off-host PostgreSQL backups and test restoring them regularly.

```bash
npm run db:migrate
npm run db:create-admin
npm run build
npm run start
```

HSTS is emitted only when `NODE_ENV=production` and `BETTER_AUTH_URL` starts with `https://`.

## Stack

- Next.js and TypeScript
- PostgreSQL, accessed only from the server
- Better Auth for local email/password authentication and PostgreSQL-backed sessions

## Local database

1. Copy `.env.example` to `.env.local` and set a random `BETTER_AUTH_SECRET` of at least 32 characters.
2. Start PostgreSQL with `docker compose --env-file .env.local up -d db`.
3. Apply the schema and seed the course offers with `npm run db:migrate`.
4. Create the initial administrator with `npm run db:create-admin`, then start the app with `npm run dev`.

The initial schema does not import demo students or reservations. It seeds the course offers so the public pages have their current content. All reservation and administration database access is performed on the server; do not expose `DATABASE_URL` or `BETTER_AUTH_SECRET` to the browser.

The local PostgreSQL schema is in `db/schema.sql`. The `docker-compose.yml` file is for local development; on the VPS, configure PostgreSQL and the application as separate system services, use a unique database password, and store database backups outside the VPS.
