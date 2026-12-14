# Sober Spend

Track your spending. Split bills with friends when you need to.

Your own tab comes first: every expense, day by day, with a month total. When you share a bill, Sober Spend keeps one balance per person across every group.

Everyone has an account, and every account and group has a QR code. Scanning it adds a friend or joins a group, so nobody has to type an email or hunt for a username.

## Features

- Personal expense tracking with a month-progress home view.
- QR connect: `soberspend://connect/<CODE>`. Codes starting `U-` add a person, codes starting `G-` join a group.
- Person-wise balances: the People tab shows one balance per person, combining every shared group and direct expense.
- Groups, with each member's share of group spend.
- Equal or exact-amount splits. The remainder is assigned automatically so shares always sum to the total.
- Settle up.
- One app-wide currency, INR or USD.

## Stack

- Expo SDK 58 (React Native 0.88, React 19) with Expo Router
- TanStack React Query for server state
- React Native Reanimated and react-native-svg for motion and custom icons/gauges
- reicon-react-native for icons
- expo-sqlite for device settings; expo-secure-store for the session
- Better Auth (Google sign-in) with `@better-auth/expo`
- Server: Nuxt 4 (Nitro), Drizzle ORM, Postgres (Neon) — in `server/`
- Bricolage Grotesque (via `@expo-google-fonts`)

The design is dark only: custom tab bar, ledger rows with gauge rules, and QR passes. No native UI components.

## Running it

Requires Node 22 and pnpm.

**1. The server** (`server/`, see [server/README.md](server/README.md)):

```bash
cd server
cp .env.example .env   # fill in DATABASE_URL, BETTER_AUTH_SECRET, Google client ID/secret
pnpm install
pnpm db:migrate        # create the tables
pnpm dev               # http://localhost:3100
```

**2. The app**, pointed at that server:

```bash
echo "EXPO_PUBLIC_API_URL=http://localhost:3100" > .env.local
pnpm install
pnpm ios       # builds a development client; Expo Go will not work
pnpm start     # start the dev server
```

Android: `pnpm android`. On an Android emulator use `http://10.0.2.2:3100`; on a phone, your
computer's LAN address (or the deployed server).

## Checks

```bash
pnpm check     # typecheck + lint + tests + expo-doctor
pnpm format    # prettier
```

## Structure

```
src/app/              routes only (Expo Router): (tabs)/ = Tab, People, Groups, You;
                      sheets: expense/new, group/new, settle, scan, qr, connect/[code]
src/domain/           pure business logic and tests (types, balances)
src/api/              backend boundary: types.ts (the Api contract), http.ts (server client), hooks.ts
server/               the backend: Nuxt 4 + Better Auth + Drizzle/Postgres (its own pnpm project)
src/features/<x>/     non-route feature code: session, settings, ledger, connect
src/components/       reusable presentational UI
src/constants/theme.ts  design tokens
src/lib/              small pure helpers: money, dates, ids, qr-payload, kv-store, query-client
```

Money is stored as integer minor units and formatted only at render.

## Backend

The app talks only to the Sober Spend server in `server/`. Sign-in is Google through Better Auth;
the session cookie is stored in SecureStore and sent with every API call. The server enforces who
can see and change what, and computes splits with the same `src/domain` code the app uses.
See AGENTS.md → Backend for the API and the rules.
