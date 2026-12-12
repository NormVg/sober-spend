# Sober Spend

Split bills with friends. Personal expense tracking comes second.

Everyone has an account, and every account and group has a QR code. Scanning it adds a friend or joins a group, so nobody has to type an email or hunt for a username.

## Features

- QR connect: `soberspend://connect/<CODE>`. Codes starting `U-` add a person, codes starting `G-` join a group.
- Person-wise balances: the People tab shows one balance per person, combining every shared group and direct expense.
- Groups, with each member's share of group spend.
- Equal or exact-amount splits. The remainder is assigned automatically so shares always sum to the total.
- Settle up.
- Personal expense tracking with a month-progress home view.
- One app-wide currency, INR or USD.

## Stack

- Expo SDK 58 (React Native 0.88, React 19) with Expo Router
- TanStack React Query for server state
- React Native Reanimated and react-native-svg for motion and custom icons/gauges
- reicon-react-native for icons
- expo-sqlite for on-device persistence
- Bricolage Grotesque (via `@expo-google-fonts`)

The design is dark only: custom tab bar, ledger rows with gauge rules, and QR passes. No native UI components.

## Setup

Requires Node 22 and pnpm.

```bash
pnpm install
pnpm ios       # builds a development client; Expo Go will not work
pnpm start     # start the dev server
```

Android: `pnpm android`.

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
src/api/              backend boundary: types.ts (the Api contract), client.ts, hooks.ts, mock/
src/features/<x>/     non-route feature code: session, settings, ledger, connect
src/components/       reusable presentational UI
src/constants/theme.ts  design tokens
src/lib/              small pure helpers: money, dates, ids, qr-payload, kv-store, query-client
```

Money is stored as integer minor units and formatted only at render.

## Backend

There is no real server yet. `src/api/client.ts` exports a mock API that persists to SQLite on the device and enforces the rules a real server must (visibility, membership, validation). Apple and Google sign-in are simulated.

To go live, implement the `Api` interface from `src/api/types.ts` against your server (for example `src/api/http.ts`) and export it from `client.ts`. No screen should need to change.
