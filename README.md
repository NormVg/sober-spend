# Sober Spend

**Know your money. Split it with friends.**

Track what you spend, month by month — and when you share a bill, keep one honest number per person
across every trip, flat and dinner.

<div>

[![CI](https://github.com/NormVg/sober-spend/actions/workflows/ci.yml/badge.svg)](https://github.com/NormVg/sober-spend/actions/workflows/ci.yml)
[![License: Proprietary](https://img.shields.io/badge/license-proprietary-red.svg)](LICENSE)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000.svg)
![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android%20%7C%20web-000.svg)

[**Download for Android**](https://github.com/NormVg/sober-spend/releases/latest/download/sober-spend-android.apk)
· [Open the web app](https://soberspend.taohq.org/app) · [soberspend.taohq.org](https://soberspend.taohq.org)

</div>

> **Proprietary software.** This repository is public so it can be read, not reused. All rights are
> reserved — see [License](#license). The Android APK is free to use as a user of the app.

## Contents

- [What it is](#what-it-is)
- [Features](#features)
- [Architecture](#architecture)
- [Repository layout](#repository-layout)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Commands](#commands)
- [API](#api)
- [AI connector (MCP)](#ai-connector-mcp)
- [Money rules](#money-rules)
- [Design language](#design-language)
- [Releases](#releases)
- [Deployment](#deployment)
- [CI](#ci)
- [Security](#security)
- [License](#license)

## What it is

Sober Spend is a personal money tracker first: every expense lands in your own tab, day by day, with
a month total that counts what you actually spent — your share, not the whole bill.

Splitting is the second half of the same ledger. Everyone has an account, everyone has a code, and
every account and group has a QR pass (`soberspend://connect/<CODE>`; `U-…` adds a friend, `G-…` joins
a group). Balances are **person-wise**: one number per person, netted across every group and every
direct expense, so "Riya is up ₹1,130 on the trip and down ₹280 on the flat" reads as **she owes you
₹850**.

The same ledger is available three ways:

| Surface          | Where                 | Notes                                           |
| ---------------- | --------------------- | ----------------------------------------------- |
| iPhone / Android | Expo app (`src/`)     | The full experience, custom dark UI             |
| Browser          | `/app` on the website | Same API, same rules, sidebar on desktop        |
| Your AI app      | `/mcp`                | MCP connector for Claude, ChatGPT, Cursor, etc. |

The Android app is distributed as an APK through [GitHub Releases](https://github.com/NormVg/sober-spend/releases);
the website's download button always points at the newest one.

## Features

- **Your own tab first.** Month-to-date hero, every expense grouped by day, each tagged by kind and
  saying what it means for you ("you lent ₹600", "owes you").
- **Person-wise balances.** One balance per person, combining every shared group and direct expense,
  with a per-group breakdown.
- **Groups.** Create a group, add people you're connected to, or hand out the group's QR pass.
- **Equal or exact splits.** Type a few exact shares and the rest is split equally; the remainder is
  assigned automatically so shares always sum to the total, to the paisa.
- **Settle up.** Record what was paid either way; balances move, the history stays.
- **QR connect.** Scan a friend or group pass to connect — no usernames, no emails to type.
- **Edit and delete.** Only the person who added an expense can change or remove it; everyone it
  touched is told.
- **Notifications.** A quiet log of what happened while you were away — an expense landed, a group
  gained someone, a payment was recorded.
- **A sum in the amount field.** `25*2+10+43` is accepted, so a bill worked out on paper can be
  typed in one go.
- **One currency.** INR or USD, chosen in **You**, applied to every amount in the app.

## Architecture

One backend, one shared domain library, three clients.

```
┌──────────────────────────────┐     ┌───────────────────────────────┐
│  Expo app — src/             │     │  Web app — server/app/        │
│  iOS · Android · browser     │     │  Nuxt + Vue at /app           │
└───────────────┬──────────────┘     └───────────────┬───────────────┘
                │  fetch + Better Auth session cookie │  $fetch
                ▼                                    ▼
        ┌─────────────────────────────────────────────────────┐
        │  Nuxt 4 / Nitro — server/                           │
        │  /api/*   the app's API (one contract)              │
        │  /mcp     the AI connector (OAuth 2.1 via Better Auth)│
        │  lib/actions.ts · lib/ledger.ts · lib/membership.ts │
        └───────────────┬───────────────────┬─────────────────┘
                        │                   │
              ┌─────────▼────────┐   ┌──────▼──────────┐
              │  src/domain      │   │  Postgres (Neon)│
              │  `#domain` alias │   │  Drizzle schema │
              │  pure, tested TS │   └─────────────────┘
              └──────────────────┘
```

Two decisions hold the whole thing together:

1. **`src/domain` is the single source of truth for money.** Splits, balances, month totals and view
   models live there as pure functions with unit tests. The server aliases the same directory as
   `#domain`, so the API, the MCP tools and the web app compute money with exactly the code the phone
   runs.
2. **Every write goes through `server/server/lib/actions.ts`.** REST routes and MCP tools are thin
   adapters over `(me, input)` functions that enforce the rules themselves — so no caller can bypass
   "only people in the group", "only friends", or "shares must sum to the total".

## Repository layout

```
.
├── src/                     Expo app (routes, UI, domain, API boundary)
│   ├── app/                 Expo Router routes only — (tabs)/ and the sheet routes
│   ├── api/                 types.ts = the `Api` contract · http.ts · hooks.ts
│   ├── components/          Reusable presentational UI
│   ├── constants/theme.ts   Every colour, font, spacing and radius
│   ├── domain/              Pure, tested business logic (types, splits, balances, views)
│   ├── features/            Non-route feature code: session, ledger, settings, connect
│   └── lib/                 Small helpers: money, dates, ids, QR payload, stores
├── server/                  Nuxt 4 backend (its own pnpm project)
│   ├── app/                 Vue web app at /app, marketing pages, OAuth pages
│   ├── server/api/          REST endpoints
│   ├── server/lib/          actions, ledger, membership, MCP tools, auth
│   ├── server/db/           Drizzle schema + migrations
│   └── nuxt.config.ts
├── scripts/                 Release + tooling scripts
├── assets/                  Icons, splash, brand files
├── app.json                 Expo config (version lives here)
└── eas.json                 EAS build profiles
```

## Tech stack

| Layer      | Choice                                                                |
| ---------- | --------------------------------------------------------------------- |
| App        | Expo SDK 58 · React Native 0.88 · React 19 · Expo Router              |
| App state  | TanStack React Query (server state) · versioned key/value stores      |
| UI         | Custom components only · Reanimated · react-native-svg · Reicon icons |
| Type       | Bricolage Grotesque                                                   |
| Backend    | Nuxt 4 (Nitro) · Drizzle ORM · Postgres (Neon)                        |
| Auth       | Better Auth · Google sign-in · MCP OAuth provider                     |
| Web        | Vue 3 through Nuxt, sharing `src/domain`                              |
| Tooling    | pnpm · TypeScript strict · ESLint · Prettier · Jest (jest-expo)       |
| Build/host | EAS Build (APK) · GitHub Releases · Vercel                            |

## Getting started

### Prerequisites

- **Node 22+** and **pnpm 10**
- **Xcode** for an iOS development build, or **EAS CLI** for cloud builds
- A **Google OAuth client** (Web application) for sign-in
- A **Postgres database** — for local work, a throwaway one:

```bash
cd server
npx create-db@latest -r ap-southeast-1 -t 24h -e .env
```

### 1. Backend

```bash
cd server
cp .env.example .env      # fill DATABASE_URL, BETTER_AUTH_SECRET, Google client id/secret
pnpm install
pnpm db:migrate           # create the tables
pnpm dev                  # http://localhost:3100
```

### 2. Expo app

```bash
# from the repo root
echo "EXPO_PUBLIC_API_URL=http://localhost:3100" > .env.local
pnpm install
pnpm ios                  # builds the development client (Expo Go won't do)
pnpm start                # starts the dev server
```

For Android: `pnpm android`. On an emulator the API is `http://10.0.2.2:3100`; on a phone it's your
computer's LAN address, or the deployed server.

### 3. Web app

The Nuxt server serves the web app at `/app`:

```bash
cd server
pnpm dev                  # then open http://localhost:3100/app
```

## Environment variables

**App** — `.env.local` for development, `eas.json` profile `env` for builds:

| Variable              | Purpose                                                      |
| --------------------- | ------------------------------------------------------------ |
| `EXPO_PUBLIC_API_URL` | Base URL of the server (e.g. `https://soberspend.taohq.org`) |

**Server** — `server/.env` (see `server/.env.example`):

| Variable                                    | Purpose                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------- |
| `DATABASE_URL`                              | Postgres connection string (Neon: use the pooled one).                          |
| `BETTER_AUTH_SECRET`                        | Random secret, 32+ chars. Changing it signs everyone out.                       |
| `BETTER_AUTH_SECRETS`                       | Optional rotation list, newest first: `2:new,1:old`.                            |
| `BETTER_AUTH_URL`                           | Public URL of the server; Google redirects to `<URL>/api/auth/callback/google`. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth client of type **Web application**.                                |
| `GITHUB_TOKEN`                              | Optional. Raises the GitHub API limit for `GET /api/releases` on the website.   |

> Environments never share a database, and each has its own `BETTER_AUTH_SECRET`: the AI connector's
> signing keys are encrypted with it, so a shared database breaks sign-in for whichever side did not
> make the key.

## Commands

**Repo root (Expo app):**

| Command                                      | Does                                              |
| -------------------------------------------- | ------------------------------------------------- |
| `pnpm start`                                 | Start the Expo dev server                         |
| `pnpm ios`                                   | Build and run the iOS development client          |
| `pnpm android`                               | Build and run the Android development client      |
| `pnpm web`                                   | Run the app in a browser                          |
| `pnpm typecheck`                             | `tsc --noEmit`                                    |
| `pnpm lint`                                  | ESLint (expo config)                              |
| `pnpm test`                                  | Jest unit tests                                   |
| `pnpm check`                                 | Typecheck + lint + tests + `expo-doctor`          |
| `pnpm format`                                | Prettier                                          |
| `pnpm release:android [major\|minor\|patch]` | Bump, build the APK, publish a GitHub Release     |
| `pnpm deploy`                                | Deploy the site and server to Vercel (production) |

**Server (`cd server`):**

| Command                | Does                                                     |
| ---------------------- | -------------------------------------------------------- |
| `pnpm dev`             | Nuxt dev server on port 3100                             |
| `pnpm build`           | Production build to `.output/`                           |
| `pnpm typecheck`       | `nuxt typecheck`                                         |
| `pnpm db:generate`     | Generate a migration from `server/db/schema.ts`          |
| `pnpm db:migrate`      | Apply migrations to the local database                   |
| `pnpm db:migrate:prod` | Apply migrations to production (`.env.production.local`) |

## API

Every route needs the Better Auth session cookie, except `GET /api/health`, `GET /api/releases` and
`/api/auth/*`. Errors are JSON as `{ data: { code, message } }`; `message` is written for the person
using the app and shown as-is.

| Route                          | Does                                                                    |
| ------------------------------ | ----------------------------------------------------------------------- |
| `GET /api/health`              | Server and database status, and whether Google sign-in is configured.   |
| `GET /api/releases`            | The project's GitHub Releases, newest first (public, cached 5 min).     |
| `/api/auth/*`                  | Better Auth: Google sign-in, session, sign-out.                         |
| `GET /api/ledger`              | Everything the signed-in user may see, in one payload.                  |
| `PATCH /api/me`                | Rename yourself.                                                        |
| `DELETE /api/me`               | Erase the account; shared history stays as "Deleted user".              |
| `POST /api/connect`            | Add a friend (`U-…`) or join a group (`G-…`) by code.                   |
| `POST /api/groups`             | Create a group with some of your connections.                           |
| `POST /api/groups/:id/members` | Add connections to a group.                                             |
| `POST /api/groups/:id/leave`   | Leave a group (only when settled up); the last one out deletes it.      |
| `POST /api/expenses`           | Add an expense; equal split, or exact shares with the rest split equal. |
| `PATCH /api/expenses/:id`      | Change an expense you added (same rules as adding).                     |
| `DELETE /api/expenses/:id`     | Delete an expense you added.                                            |
| `POST /api/settlements`        | Record a repayment with a friend.                                       |
| `DELETE /api/friends/:id`      | Remove a direct friend, once you are settled up overall.                |
| `GET /api/notifications`       | Recent activity, newest first, with the unread count.                   |
| `POST /api/notifications/read` | Mark everything as seen.                                                |

The client contract lives in [`src/api/types.ts`](src/api/types.ts); [http.ts](src/api/http.ts)
implements it and `hooks.ts` wraps it for React Query.

### Rules the server enforces

- You only see groups you belong to, expenses in those groups or that involve you, and settlements in
  your groups or with you.
- You can only split or settle with people you are connected to — a friend, or someone you share a
  group with. In a group, everyone must be a member.
- Splits always sum to the amount; exact shares may not exceed or fall short of it.
- Only the creator can edit or delete an expense; only the creator's own expenses appear as editable.
- Nothing ends (leave a group, remove a friend) while money is open between you and the people
  involved.

## AI connector (MCP)

`POST /mcp` serves the ledger to AI apps over the Model Context Protocol. Better Auth makes the
server their OAuth provider: the app registers (a client metadata document, or open dynamic
registration), sends you through `/authorize/sign-in` and `/authorize/consent`, and receives a JWT
bound to `/mcp`.

- **Scopes:** `ledger:read`, `ledger:write`. Write tools ask for a step up instead of failing.
- **Transport:** stateless Streamable HTTP (no held-open streams on serverless).
- **Tools:** `get_balances`, `list_expenses`, `list_groups`, `list_people`, `get_my_code`,
  `add_expense`, `settle_up`, `delete_expense`.
- **Rules:** the tools call the same `lib/actions.ts` functions as the API, so every rule above still
  holds.

Add it in Claude or ChatGPT with the address `https://soberspend.taohq.org/mcp`. Discovery is served
at `/.well-known/...`.

## Money rules

Money is **integer minor units** (paise/cents) everywhere — schema, domain, API. It is formatted only
at render.

```ts
import { splitEqually, splitWithFixed } from '@/domain/balances';

splitEqually(1000, ['me', 'aman', 'riya']);
// [{ me: 334 }, { aman: 333 }, { riya: 333 }]  — always sums to 1000

splitWithFixed(100000, ['me', 'aman', 'riya'], { riya: 40000 });
// riya pays exactly 400, me and aman share the remaining 600 equally
```

- `pairBalance(me, other, expenses, settlements)` — one balance per person, with a per-group
  breakdown (`null` = outside groups).
- `groupNets(members, expenses, settlements)` — each member's net inside a group; sums to zero.
- `spentBy(me, expenses, range)` — your own share, for the month hero.
- `impactOf(expense, me)` — did I lend, borrow, or just spend?

`src/domain` imports nothing from React or Expo, and every change to balances ships with a test
(`src/domain/__tests__`).

## Design language

A ledger in the dark: calm, precise, professional. Dark only; identical on iOS and Android.

- **Hierarchy by contrast, not more colour.** `blush` is the one loud thing on a screen; `text` is
  titles and row amounts; `muted` and `faint` are supporting words. Raspberry `rule` is the brand
  accent. Money colours are semantic only: `owed` (mint), `owe` (coral), `settled` (zero).
- **Every kind of expense has a colour and icon**, shown inline as a mark and as tinted chips.
  People get a steady colour from their name.
- **Paper for money.** `Pass` is the ticket for QR codes; `Receipt` is the slip for an expense, with
  torn edges, dotted leaders and one plain sentence underneath.
- **Custom chrome.** Own tab bar, top bars, sheets, segmented controls, toasts. No native UI
  components, no gradients, no shadows, no glass.
- **Motion without bounce.** Ease-out-quint glides, presses dip to 0.97, rows fade up with ≤35 ms
  stagger, user-triggered motion under 300 ms.
- All tokens live in [`src/constants/theme.ts`](src/constants/theme.ts).

## Releases

The Android app ships as an APK on **GitHub Releases**. The website's download button points at the
stable address

```
https://github.com/NormVg/sober-spend/releases/latest/download/sober-spend-android.apk
```

so it always serves the newest release without a redeploy.

**Cut a release** — the version is bumped _before_ the build, every time:

```bash
pnpm release:android          # 1.0.0 → 1.0.1, build, publish  (patch)
pnpm release:android minor    # 1.0.1 → 1.1.0
pnpm release:android major    # 1.1.0 → 2.0.0
```

`scripts/release-android.mjs` does the whole thing in order:

1. Bumps `expo.version` in `app.json` (the APK's `versionName`).
2. Builds the APK with EAS (`preview` profile, `buildType: apk`).
3. Refuses to publish if the build's reported version doesn't match the bump.
4. Downloads the APK and attaches it to the GitHub Release **as** `sober-spend-android.apk`.
5. Commits and pushes the version bump, tags `vX.Y.Z`, and publishes the release as latest.

Store builds use EAS production instead:

```bash
eas build --profile production      # auto-increments the build number
eas update --channel production     # over-the-air JavaScript fixes
```

## Deployment

The backend, the web app and the marketing site are one Vercel project (`sober-spend-server`, root
`server/`), with functions in `sin1` beside the Neon database. The Expo app is built separately with
EAS and distributed as an APK.

```bash
# migrations first, whenever the schema changes
cd server && pnpm db:migrate:prod

# deploy from the repo root
vercel deploy --prod
```

## CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request to `main`:

- App: install, `tsc --noEmit`, lint, Jest.
- Server: install, `nuxt typecheck`, `nuxt build`.

## Security

- No secrets in this repository. Public configuration uses `EXPO_PUBLIC_*`; secrets live in EAS and
  Vercel environment variables, and in `server/.env` locally (never committed).
- The session cookie is stored in SecureStore on the phone and sent explicitly; the web uses a
  first-party cookie.
- All writes are authorised server-side. MCP tokens are bound to `/mcp`, JWTs rotate every 90 days,
  and the rate limiter lives in Postgres so every serverless instance shares it.
- Report a vulnerability privately to <https://taohq.org> rather than opening a public issue.

## License

**Proprietary — all rights reserved.** Copyright © 2026 TaoHQ.

This repository is public for reading and evaluation only. No permission is granted to use, copy,
modify, deploy, redistribute or create derivative works from it. See [LICENSE](LICENSE) for the full
terms; licensing enquiries go to <https://taohq.org>.

Third-party open-source dependencies keep their own licences.
