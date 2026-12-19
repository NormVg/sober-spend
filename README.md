# Sober Spend

**Know where your money goes. Split the rest with friends, without the awkward part.**

Sober Spend is a money app for your own spending first. When you share a bill, the same app keeps
one honest number between you and each friend. It is calm, dark and quick, and it never asks you to
do maths.

<div>

[![CI](https://github.com/NormVg/sober-spend/actions/workflows/ci.yml/badge.svg)](https://github.com/NormVg/sober-spend/actions/workflows/ci.yml)
[![License: Proprietary](https://img.shields.io/badge/license-proprietary-red.svg)](LICENSE)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000.svg)
![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android%20%7C%20web-000.svg)

[**Download for Android**](https://github.com/NormVg/sober-spend/releases/latest/download/sober-spend-android.apk)
· [Open the web app](https://soberspend.taohq.org/app) · [soberspend.taohq.org](https://soberspend.taohq.org)

</div>

> **Proprietary software.** This repository is public so people can read it, not reuse it. All
> rights are reserved. See [License](#license). The Android app is free to use.

## Contents

- [Why it exists](#why-it-exists)
- [What you can do](#what-you-can-do)
- [How it feels](#how-it-feels)
- [Your privacy](#your-privacy)
- [Get it](#get-it)
- [For developers](#for-developers)

## Why it exists

Most money apps make you choose. A budget app does not know about the dinner you split. A
bill-splitting app does not know what you spent on your own. So the month never adds up.

Sober Spend keeps both in one place. Your tab counts only your share of each bill. A loan to a friend
is not spending. A friend paying you back is not income. The number at the top is what you really
spent this month.

## What you can do

### Track your month

- **See the month at a glance.** One bar shows your budget and where it went, by kind: food, travel,
  bills, fun and more. A small mark shows where you should be today if you spend evenly.
- **Add an expense in seconds.** Type the amount (sums like `250*2+40` work), pick a kind, save.
- **Set a monthly budget.** Only you see it. Home tells you how much is left and how many days remain.
- **Look back.** See any month by kind, compare it with the month before, and search every expense
  by date, kind or person.

### Pay with a scan

- **Scan any UPI QR code** at a shop or from a friend. The amount and the kind fill in for you. Save
  it, split it if you shared it, and Sober Spend hands the payment to your UPI app.
- **Pay a friend who uses Sober Spend.** The app knows their UPI ID, so it counts the payment as
  money you gave them, not as spending.

### Split with friends

- **Connect with a scan.** Every person and every group has a QR code. Scan it, see who it is, then
  choose to connect. No usernames and no phone numbers.
- **One balance per person.** Trips, the flat, a dinner: Sober Spend adds them up into one number for
  each friend. "Riya owes you ₹850" is the whole answer.
- **Split equally or exactly.** Give one person their exact share and split the rest. Shares always
  add up to the total, to the paisa.
- **Groups that ask first.** Turn on "Ask before people join" and new people wait until someone in
  the group lets them in.

### Lend, borrow and settle

- **Gave and Got.** Lent a friend ₹3,000? Paid someone back? Record it in two taps. It changes what
  you owe each other and never touches your spending.
- **Settle up.** Pay the exact balance through UPI, or record a payment made some other way.

### Plan ahead

- **Subscriptions.** Add Netflix, the gym or your phone plan, monthly or yearly. Sober Spend records
  each renewal for you, or asks first if you prefer. It can spot a subscription from a UPI AutoPay
  code.
- **Wishlist.** Keep a list of things you want to buy later. Each one shows whether it fits what is
  left of this month's budget, and how long you have wanted it. Bought it? One tap records it.

### Ask your AI

- **Use Sober Spend from Claude or ChatGPT.** Ask "Who owes me?" in your own words. Send a photo
  of a bill and say "split this with Piyush and Ankit". Paste your bank messages and say "add
  these". It answers from your real numbers.

## How it feels

- **Calm.** A dark ledger with one bright thing on each screen: the number that matters.
- **Honest colours.** Mint means money comes to you. Coral means you owe. Red is only for things you
  cannot undo, and those always ask first.
- **Small rewards.** A tick draws itself when you save. A coin drops into the chai when you settle
  up. Confetti is rare: you have to earn it.
- **Quiet sounds.** Short, soft sounds for saving, paying and connecting. Turn them off any time.

## Your privacy

- **Your budget, wishlist and subscriptions are yours.** Friends never see them. AI apps you
  connect can read and change them for you.
- **Friends see only what you share:** the expenses and payments between you.
- **Sign in with Google.** Sober Spend never sees your Google password.
- **Delete your account any time** from Settings. Your personal data goes with it.

## Get it

- **Android:** [download the latest app](https://github.com/NormVg/sober-spend/releases/latest/download/sober-spend-android.apk).
- **Any browser:** [open the web app](https://soberspend.taohq.org/app).
- **Website:** [soberspend.taohq.org](https://soberspend.taohq.org).

---

# For developers

Everything below is technical: how the app is built, run and released.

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
