# Tag-in client

The web app for Tag-in: fan circles for football, films and books. React 19, TypeScript (strict), Vite, Redux Toolkit Query, React Router and Tailwind CSS 4.

## Requirements

- Node.js 24.x (see `engines` in `package.json`)
- npm

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:5173. In development the app talks to a mock server (MSW) that runs in the browser, so no backend or database is needed.

### Mock accounts

| What | Value |
|---|---|
| Demo login | `demo@pinned.test` / `pinnedbeta` |
| Invite codes | `PINNED26` (works), `BETA001` (works once), `USEDUP26` (shows "used up") |
| Taken username | `johnnymax` |

The mock server limits auth requests to 10 per minute, like the real one. Its data resets when the page reloads.

### Run against the real server

1. Start the server on port 4001 (see the root README).
2. In `client/`, copy `.env.example` to `.env.local`. It sets `VITE_USE_MOCKS=false`.
3. Restart `npm run dev`.

Vite forwards every `/api` request to http://localhost:4001, so the browser sees one site and the session cookie works. Set `VITE_USE_MOCKS=true` in `.env.local` to go back to mocks.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server (mock API unless `VITE_USE_MOCKS=false`) |
| `npm run build` | Typecheck and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Check types |
| `npm run lint` | Check code quality with ESLint |
| `npm run format` | Format `src/` with Prettier |
| `npm run format:check` | Check formatting without changing files (what CI runs) |
| `npm test` | Run all tests once |
| `npm run test:watch` | Re-run tests on every save |

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `/api/v1` | Where API requests go |
| `VITE_USE_MOCKS` | on in development, off in builds | `false` turns the mock server off in development; `true` turns it on in a production build |

## Tests

Vitest with Testing Library and jsdom. Each test sets the fake server's answers itself, using MSW in Node (`src/test/server.ts`), so tests are fast and never reach a real server.

- `src/features/auth/*.test.ts`: input rules and redirect safety
- `src/pages/*.test.tsx`: the real Log in and Sign up pages with the real routes and guards

Tests cover behaviour, not looks: check layout, dark mode and real phones by hand.

## Folder structure

```
src/
  app/          store, API calls, routes, router, brand name
  components/   shared layout (bottom tabs, side nav)
  features/     code per area: auth, circles, events
  lib/          small helpers (errors, theme)
  mocks/        MSW handlers and mock data for development
  pages/        one file per screen
  test/         test setup and helpers
  types/        shared TypeScript types
```

## How sign-in works

The server keeps the session in an httpOnly cookie. On load the app asks `/auth/me`. A 401 means signed out, not an error. Pages inside the app are wrapped in `RequireSession`, which sends signed-out visitors to Log in and back to where they were going afterwards. Log in and Sign up are wrapped in `GuestOnly`, which sends signed-in users into the app.

## Known limits

- The beta ships as a Capacitor app (spec section 16), which logs in with a Bearer token instead of the cookie. Not set up yet.
- A web version would need `/api` forwarded to the server on the same site, so the session cookie works in Safari (spec section 6).
- The server has no Events API yet. Against the real server, Home shows its error state; events come from mocks until that API exists.