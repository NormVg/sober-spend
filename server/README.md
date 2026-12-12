# Sober Spend server

The backend for the Sober Spend app, built on [Nuxt 4](https://nuxt.com). API routes live in
`server/api/` (Nitro), so `server/api/health.get.ts` answers `GET /api/health`.

It is its own pnpm project, separate from the Expo app at the repo root.

```bash
cd server
pnpm install
pnpm dev        # http://localhost:3000
pnpm build      # production build in .output/
node .output/server/index.mjs
```

The app still talks to its in-app mock (`src/api/mock/`). To switch over, implement the `Api`
contract from `src/api/types.ts` here and against these routes in `src/api/http.ts`
(see the root AGENTS.md, "Backend").
