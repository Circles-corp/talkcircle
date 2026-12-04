# Tag-in

Where fans talk about football, films and books. Fans join circles for the clubs, films and books they love, post and comment, chat live inside their circles and message each other directly.

> **Status:** building the beta. The beta ships as an iOS and Android app built with Capacitor. The full plan is in `docs/SPEC.md`.

## What's in this repo

| Folder | What it is |
|---|---|
| `client/` | React 19, Vite and TypeScript app with Tailwind CSS 4, RTK Query and React Router. Details in `client/README.md` |
| `server/` | Express 5 and TypeScript API with MongoDB (Mongoose), Zod validation and JWT sessions |
| `docs/SPEC.md` | The spec: features, data models, API and rules. It is the source of truth |
| `postman/` | Postman collection for API tests, run with Newman |
| `.github/workflows/ci.yml` | CI: format, typecheck, lint, tests and build for client and server |

## Progress

- **Done:** sign up with invite codes, log in, log out and sessions; circles API (list, view, join, leave); client landing, log in, sign up and profile screens; tests and CI
- **Next:** the beta phases: app shell, profiles and follows, events, posts, live circle chat, direct messages with notifications, safety, and the beta build

## Running locally

You need Node.js 24 and a MongoDB Atlas connection string. Joining circles uses transactions, which need a replica set, and Atlas provides one.

### Server

```bash
cd server
npm ci
cp .env.example .env
npm run dev
```

Fill in `MONGODB_URI` and `JWT_SECRET` in `server/.env` before `npm run dev`. The API runs on http://localhost:4001.

Sign-up needs an invite code. Create one with:

```bash
npm run invite
```

### Client

```bash
cd client
npm ci
npm run dev
```

The app runs on http://localhost:5173. It uses mock data by default; see `client/README.md` for the mock accounts.

## Checks

Run these inside `client/` and `server/` before opening a pull request:

```bash
npm run format:check
npm run typecheck
npm run lint
npm test
npm run build
```

With the server running, `npm run test:api` in `server/` runs the Postman collection.

## Contributing

Read `CONTRIBUTING.md` first. Every change goes through a pull request, and CI must pass before merging.

## Team

- **Johnnymax (John Achadu):** founder and lead developer
- **Joshua:** backend contributor (circles API)