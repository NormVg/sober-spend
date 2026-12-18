This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Product

Sober Spend is a personal money tracking app with bill splitting for friends. Your own tab
comes first; splitting is there when you share something. Everyone has an account. Each account and group has a QR code (`soberspend://connect/<CODE>`);
scanning it adds a friend (`U-…`) or joins a group (`G-…`). The People tab is person-wise: one
balance per person combining every shared group and direct expense. Scanning a shop's or a
person's payment QR opens the expense form prefilled (split it like any expense) and, after it
saves, hands it to the chosen UPI app; no UPI app reports back, so the row is what the person
confirms, and deleting it is the correction. On Android the handoff is a generated QR PNG sent
straight into one installed UPI app (local module `modules/upi-share`, `ACTION_SEND image/png` +
`setPackage`), because UPI apps refuse third-party `upi://` payment links; iOS keeps the deep link.

## Project structure

```
src/app/              routes only (Expo Router). (tabs)/ = Tab, People, Groups, You (custom tab bar).
                      Sheets (presentation: fullScreenModal): expense/new, group/new, settle, scan,
                      payment-app, qr, connect/[code]
src/domain/           pure business logic, no React/Expo imports: types.ts, balances.ts, upi.ts
                      (+ __tests__)
src/api/              backend boundary. types.ts = the `Api` contract, http.ts = the server client,
                      hooks.ts = React Query hooks
server/               the backend (Nuxt 4 + Better Auth + Drizzle/Postgres), its own pnpm project
src/features/<x>/     feature code that isn't a route: session, settings, ledger (selectors, rows), connect,
                      upi (native QR-share wrapper)
modules/upi-share/    local Android Expo module: lists installed UPI apps, sends a payment QR PNG
                      to one of them (needs `./plugins/withUpiQueries` for <queries>; rebuild to use)
src/components/       reusable presentational UI (Text, Numeral, LedgerRow, Tile, Hero, TabBar, Pass, Icon, Button, Chip, Segmented, EmptyState…)
src/constants/theme.ts  design tokens — the only place colors, fonts, spacing, radii are defined
src/lib/              small pure helpers: money, dates, ids, qr-payload, kv-store, query-client
```

Package manager is **pnpm** (`pnpm-lock.yaml`). Add Expo/RN packages with `npx expo install <pkg>`.

## Backend

`server/` is the backend: a Nuxt 4 app (Nitro API routes) on Postgres (Neon) with Drizzle, and
Better Auth for sign-in. It is its own pnpm project; the app's tooling ignores it.

- **Auth:** Google only, through Better Auth (`server/server/lib/auth.ts`, plugin `@better-auth/expo`).
  The app uses `authClient` (`src/lib/auth-client.ts`): Google opens in the system browser, the
  session cookie is kept in SecureStore, and `useSession` (`src/features/session/session.ts`) gates
  navigation. Every API request sends that cookie (`src/api/http.ts`).
- **API:** `src/api/types.ts` is the contract; `server/server/api/*` implements it (`GET /api/ledger`,
  `PATCH /api/me`, `POST /api/connect`, `POST /api/groups`, `POST /api/expenses`,
  `DELETE /api/expenses/:id`, `POST /api/settlements`). Errors come back as
  `{ data: { code, message } }`; `message` is written for the user and shown as-is.
- **Shared logic:** the server imports `src/domain` (alias `#domain`), so splits are computed by the
  same tested code on both sides. Keep `src/domain` free of app imports.
- **Rules the server enforces:** users only see groups they belong to, expenses in those groups or
  that involve them, and settlements in their groups or with them; you can only split or settle with
  people you're connected to (friends or shared groups); splits always sum to the amount; only the
  creator deletes.
- **Web app:** `/app` is a Nuxt (Vue) app in `server/app/pages/app/`, not the Expo export: a
  sidebar layout on desktop, tab bar on phones (`layouts/ledger.vue`), sheets as dialogs named in
  the URL (`?sheet=add|expense|settle|group|code|scan`, `components/sheet/`). It calls the same
  API, and its balances and splits come from `src/domain` (`app/utils/ledger.ts`), so keep the two
  apps' rules in one place. `/app/connect/<CODE>` is what every QR links to.
- **AI connector (MCP):** `POST /mcp` (`server/server/routes/mcp.ts`) serves the ledger to AI apps
  (Claude, ChatGPT, Cursor…). Better Auth's `mcp()` plugin makes the server their OAuth provider:
  apps register (CIMD, or open dynamic registration), send you to `/authorize/sign-in` and
  `/authorize/consent` (Nuxt pages), and get a JWT bound to `/mcp`. Scopes: `ledger:read`,
  `ledger:write` (write tools step up). Tools live in `server/server/lib/mcp-tools.ts` and call the
  same code as the API (`lib/actions.ts`, `lib/ledger.ts`), so every rule above still holds.
  Discovery is served at the root by `server/server/routes/.well-known/[...path].ts`.
- **Schema changes:** edit `server/server/db/schema.ts`, then `pnpm db:generate` and
  `pnpm db:migrate` (local database), then `pnpm db:migrate:prod` before deploying (reads only
  `server/.env.production.local`). Never edit an applied migration.
- **Environments never share a database.** Local development and testing run on a throwaway
  Prisma Postgres: `npx create-db@latest -r ap-southeast-1 -t 24h -e .env` (in `server/`; it
  writes `DATABASE_URL`), then `pnpm db:migrate`. Make a new one when it expires.
  Production is Neon (ap-southeast-1).
  Each environment has its own `BETTER_AUTH_SECRET`, and the AI connector's signing keys are
  encrypted with it, so a shared database breaks sign-in for whichever side didn't make the key.
  Rotate a secret with `BETTER_AUTH_SECRETS="2:new,1:old"`, never by replacing it outright.
- **Hosting:** Vercel, project `sober-spend-server` (root `server/`), functions in `sin1` beside
  the database (`nitro.vercel.functions.regions` in `nuxt.config.ts`; Nitro's top-level `regions` is
  edge-only and a `vercel.json` region is ignored by its output). Deploy from the repo root: `vercel deploy --prod`. The MCP route is stateless
  (Streamable HTTP, no sessions), so it scales like any other function; rate limits live in
  Postgres so every instance shares them.
- **Config:** server env in `server/.env` (see `server/.env.example`); the app's server URL is
  `EXPO_PUBLIC_API_URL` (`.env.local` for development, `eas.json` profile `env` for builds).

## Design language

A ledger in the dark: calm, precise, professional. Dark only; identical on iOS and Android.

- **Hierarchy by contrast, not by more color** (`Colors`): `blush` is level 1 — the one loud thing on
  a screen (the hero amount, the primary button). `text` is level 2 — titles, row amounts. `muted`,
  then `faint`, for supporting words. Raspberry `rule` is the brand accent: the rule under a hero,
  the wordmark dot. Money colors are semantic only: `owed` (mint) = coming to you, `owe` (coral) =
  you owe, `settled` = zero. Never highlight a zero.
- **Color tags**: every kind of expense has a color and icon (`CATEGORY_META` in
  `src/features/ledger/categories.ts`), shown inline as a `CategoryMark` (small icon in its color
  before the caption) and as tinted chips in the form. No tinted icon tiles — they read as template.
  People get a steady color from their name (`personColor`); groups show an `AvatarStack`.
- **Rows** (`LedgerRow`): words left (avatar only for people), amount right with what it means for
  you underneath ("you lent ₹600", "owes you"), a hairline below. Every list is built from these.
- **Paper**: money gets paper. `Pass` is the blush ticket (personal and group QR codes); `Receipt` is
  the slip for an expense — torn zig-zag edge, `Perforation`, `LeaderLine` dotted leaders from name
  to amount, the total at the bottom, and one plain sentence under it on what it means for you.
  Empty states show a fan of mini receipts.
- **Destructive actions are red** (`danger`, distinct from the coral of "you owe"): sign out,
  delete, reset — and they confirm first.
- **Numerals** (`Numeral`): Bricolage Grotesque Bold, tight tracking; symbol and decimals set small.
  Hero 84 (counts up), row 26. Never thin weights for amounts.
- **Type**: Bricolage Grotesque only (`Fonts`). Titles 800, labels 600 tracked caps.
- **Icons**: Reicon only (`reicon-react-native`, reicon.dev), through `Icon` with semantic names.
  Outline by default, Filled for active states (tab bar).
- **Custom chrome, no native UI components**: our own tab bar (icon + word, a sliding indicator on
  the top rule), a floating add button above it, our own top bars, full-screen sheets
  (`SheetHeader`) whose main action is pinned in a `StickyFooter` that rides above the keyboard,
  `Segmented` controls, `showToast` for confirmations (name the result: "Expense deleted").
- **Motion** (`src/components/motion.tsx`): no bounce, ever — no springs with overshoot, no
  zoom-ins. Ease-out-quint glides (`Curves.move`, 280ms), presses dip to 0.97–0.98 in 110ms, rows
  fade up with ≤35ms stagger, user-triggered motion under 300ms. Reanimated: write shared values
  with `.set()` (React Compiler).
- **The logo loader** (`LogoLoader`, `src/components/logo-loader.tsx`): the brand mark redrawn in
  SVG, the rupee dropping into the chai on a seamless 1.8s loop (timings in `logo-loader-loop.ts`).
  It is the app's only wait mark: full-screen waits (web boot screen, the first moment of
  `Loading`, the sign-in logo while Google opens). Never a spinner; in-button waits keep their
  label ("Saving…"). Reduce motion: the mark holds still and breathes.
- **States**: loading (`Loading`) is the logo loader, looping until the page is ready (no skeletons).
  Empty pages use `EmptyState` with tile art, one line on what belongs here, and a primary + secondary action.
  Every list has pull to reload (`Refresh`).
- Restraint: no gradients, no shadows, no glass.

## Production rules

- **How to change code (`coding-guidelines` skill):** use it for every feature, fix and review.
  State assumptions before coding. Write the least code that does the job. Change only the lines the
  task needs, and remove only what your change made unused. Define how you will prove it works (a
  test, a check, a simulator look), then prove it.
- **Writing for machines (`asd-ste100` skill):** text that an AI or a program reads without a person to
  ask follows Simplified Technical English. **Strict** mode: AI connector tool descriptions and
  server instructions (`server/server/lib/mcp-tools.ts`), agent briefs, and code comments that
  state a rule. **STE-flavored** mode: `AGENTS.md`, READMEs, commit messages and PR descriptions.
  Check with `python3 .agents/skills/asd-ste100/scripts/ste-lint.py <file>`. App and web copy is
  NOT in scope: it keeps the friendly voice in Design language.

- **Quality gate:** `pnpm check` (typecheck + lint + tests + expo-doctor) must pass before a task is done.
  Run `pnpm format` on changed files.
- **TypeScript strict.** No `any`, no `@ts-ignore` without a comment explaining why. Use `@/` imports.
- **Money:** integer minor units (`amountMinor`) everywhere. Split with `splitEqually` so shares always sum to
  the total. Format only at render (`formatMoney`, `Numeral`). One app-wide currency (INR/USD) chosen in You.
- **Domain logic stays pure** in `src/domain` and is unit-tested. Any change to balances needs a test.
- **Server state** goes through React Query hooks in `src/api/hooks.ts`; mutations invalidate the ledger.
  Device-only state (preferences, pending links, UI) lives in zustand stores in `src/stores/`, read
  with selectors (`useStore((s) => s.x)`); persisted ones use `persist` over `kvStorage`
  (`src/lib/kv-store.ts`) with a versioned key (`store:<name>:v1`), `version` and `migrate`.
  Never copy server data into a store: React Query owns it.
- **Screens handle all states:** loading (`Loading`), error with retry (`ErrorState`), empty with a next
  action (`EmptyState`). Mutations show the server's error message in an alert.
- **Navigation:** auth gating via `Stack.Protected` in `src/app/_layout.tsx`. Use typed routes.
- **UI:** custom components only (see Design language); `Pressable` with pressed feedback, haptics on
  primary actions, `borderCurve: 'continuous'`. Check every UI change in the simulator before calling it done.
- **Accessibility:** interactive elements have `accessibilityRole` and a label when there's no visible text;
  touch targets ≥ 44pt; numerals carry an accessible label with the currency.
- **Performance:** unbounded lists use `FlatList`. React Compiler is on — no manual `useMemo`/`useCallback`
  unless profiling shows a need (QR matrix generation is the exception).
- **Errors:** root layout exports `ErrorBoundary`. Never swallow errors silently.
- **Secrets:** never commit keys. Public config in `EXPO_PUBLIC_*`; secrets in EAS environment variables.
- **Native changes** (new native modules, `app.json` plugins) need a rebuild: `pnpm ios`. Expo Go won't work.
- **Releases:** `eas build --profile production` (auto-increments build number); OTA fixes with
  `eas update --channel production`. Bump `version` in app.json for store releases.
