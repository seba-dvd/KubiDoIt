# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

KubiDoIt is a to-do app built for the SOPM course at Universitatea Transilvania din Brașov. The monorepo scaffold exists (`shared/`, `web/`, `mobile/`, `supabase/`, `docs/`, `.github/`) and both apps sign in with Supabase and load the user's tasks from it (with a `.env`; without one they fall back to mock data in demo mode). Realtime sync (R5) is on `main` since v1.7.0. R8 (groups): the backend (migration `20261209120000_groups`, applied in production) and the shared API (`shared/src/api/groups.ts`) are on `main` since PR #111; the web and mobile screens are not started. Account security (#98–#103: own SMTP via Brevo, email confirmation, password rules, password reset, security notifications, new-device email) is done and verified in production. The published web app (https://kubi-do-it.vercel.app) uses the production Supabase project. `main` is protected: changes land through PRs with a green `verify` CI check (reviews are on request: authors merge their own PRs and add David, the PM, as reviewer only when they want one) and merge commits only (no squash/rebase, so version tags stay in history). The task division per milestone and person is in `docs/plan-proiect.md` (deadlines still "de stabilit"); the charter lives in `docs/project-charter/`.

### Version pins (keep them in sync)

- `react` / `react-dom` are pinned to **19.2.3 in `web/`** and **19.3.0 in `mobile/`** (the version Expo SDK 58 requires), so npm installs two copies of React. That is harmless while `shared/` has no React code; align both to the Expo version before any shared hook or component.
- `typescript` stays on **~6.0** (npm `latest` is 7.x, but typescript-eslint supports `<6.1`).
- `react-router` stays on **7.x** (8.x exists; the README specifies 7).
- Mobile session storage uses `expo-sqlite/localStorage` (Expo's current Supabase guide), not AsyncStorage.

The user communicates primarily in Romanian. The README, commit messages, and documentation are in Romanian — match that language when writing user-facing content (UI copy, docs). Code identifiers stay in English.

## Architecture

Monorepo using **npm workspaces** — a single `npm install` at the root installs everything. Three workspace packages share one codebase:

- `@kubidoit/shared` (`shared/src/`) — the **single source of truth** for cross-platform logic: types, `computeStatus()` for task state, color/label maps, mock data. Both apps import from `@kubidoit/shared`. New shared logic must land here, not be duplicated in `web/` or `mobile/`.
- `@kubidoit/web` (`web/`) — React 19 + Vite + TypeScript + React Router 7. Entry pages: Login, Tasks, Stats. Supabase client at `web/src/lib/supabase.ts`.
- `@kubidoit/mobile` (`mobile/`) — React Native via Expo SDK 58 + Expo Router + React Native Paper. Screens live in `mobile/app/` as Expo Router files (tabs: Tasks, Stats, Profile). Supabase client at `mobile/lib/supabase.ts`.

Backend is **Supabase** (Postgres + Auth + Row Level Security + Realtime). SQL migrations live in `supabase/migrations/` and must be applied **in filename order**. Data isolation and multi-user group tasks rely on RLS policies — never bypass RLS by using the `service_role` key in app code (it must never appear in any file in the repo). Only the **anon**/**publishable** key is embedded in the client bundles.

### Env vars

Web uses Vite-style vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`); mobile uses Expo-style vars (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`). The two app packages each have their own `.env` (copied from `.env.example`); these are gitignored. Apps boot with no `.env` present (demo mode with mock data). The published web app gets its vars from Vercel (_Project Settings → Environment Variables_, Production); without them the Vercel build runs in demo mode.

## Commands (run from repo root)

| Command              | Purpose                                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm install`        | Install all workspaces (always run from root, not inside a package)                                                  |
| `npm run dev:web`    | Start Vite dev server at http://localhost:5173                                                                       |
| `npm run dev:mobile` | Start Expo dev server (press `a` for Android emulator, `w` for web preview; Expo Go on same Wi-Fi for a real device) |
| `npm run build:web`  | Production build for web                                                                                             |
| `npm test`           | Vitest unit tests (lives in `shared/`)                                                                               |
| `npm run lint`       | ESLint across the whole monorepo                                                                                     |
| `npm run typecheck`  | TypeScript check across all packages                                                                                 |
| `npm run format`     | Prettier                                                                                                             |

**Single Vitest file:** `npm test -- shared/src/path/to/file.test.ts` (or `-t "<test name>"` to filter).

**Adding deps:** web via `npm install <pkg> -w @kubidoit/web` from root. **Mobile is the exception** — `cd mobile && npx expo install <pkg>` so Expo picks a version compatible with the current SDK; do not install mobile deps with plain `npm install -w`.

**Supabase migrations:** either paste each file into the Supabase SQL Editor in filename order, or `npx supabase login && npx supabase link --project-ref <id> && npx supabase db push --remote` (Supabase CLI 3 targets the local Docker stack unless `--remote` is passed). Regenerate types with `npx supabase gen types --remote > shared/src/database.types.ts` (Git Bash; PowerShell 5 `>` writes UTF-16). The RLS tests are `supabase/tests/rls_tasks.sql`, `rls_groups.sql` and `rls_known_devices.sql`: run each with `npx supabase db query --remote -f supabase/tests/<file>` or paste it into the SQL Editor; they roll back and fail on the first broken `assert`. In agent runs, a writing `db query --remote` needs `--yes` (only after the user agrees). The Supabase MCP server in `.mcp.json` is read-only.

**Edge Function:** `supabase/functions/notify-new-device` (#103), deployed with `npx supabase functions deploy notify-new-device --no-verify-jwt`. Its secrets (`NOTIFY_WEBHOOK_SECRET`, `BREVO_API_KEY`, `NOTIFY_FROM_EMAIL`) live only in Supabase; details in `docs/schema-bd.md`.

Node **22.12+** is required (24 LTS recommended).

## Workflow conventions

- Never commit directly to `main`. Each member has a personal branch created from their GitHub issue (`docs/andreas-pm`, `feature/tudor-web`, `feature/andrei-mobile`, `feature/david-backend`): one PR per task from it with `Closes #<issue>`, and the branch is kept after merge. Larger work may use a separate `feature/<slug>`, `fix/<slug>`, `chore/<slug>` or `docs/<slug>` branch.
- Every plan task is a GitHub issue, grouped into milestones by the charter dates (Ședința 2–6: 22.10, 05.11, 19.11, 03.12, 17.12.2026). Per-member guides live in `docs/echipa/`.
- **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:` …). Commit subjects in English following the Conventional Commits examples in the README.
- Pre-PR gate: `npm run lint && npm run typecheck && npm test` must pass. Reviews are on request: authors merge their own PRs once `verify` is green; David (PM) reviews when asked.
- **Versioning:** one SemVer version for the whole monorepo (all `package.json` files + `mobile/app.json`), tagged `vX.Y.Z` with a GitHub Release. `feat` → MINOR, `fix`/`refactor`/`docs`/`chore` → PATCH, breaking (`!` / `BREAKING CHANGE:`) → MAJOR. History and the release steps are in `CHANGELOG.md` (Romanian).
- Team ownership (useful when deciding who/what a change touches): web → Mituleci Tudor, mobile → Kubanda Andrei, project management and Supabase/backend/security → Pilat David, requirements/QA/testing/docs → Nicolescu Andreas.

## Capcane cunoscute

- Versiunea React nu mai e aceeași: `web/` are 19.2.3, iar `mobile/` are 19.3.0, deci `package-lock.json` instalează două copii de React. Aliniază-le înainte de orice cod comun cu hook-uri.
- `deploy-web.yml` publică pe Vercel la orice push pe `main`, fără să aștepte jobul `verify`.
- Testele RLS (`supabase/tests/rls_tasks.sql`, `rls_groups.sql`, `rls_known_devices.sql`) se rulează doar manual; nu sunt în CI.
- Supabase Realtime nu aplică RLS evenimentelor DELETE: toți abonații primesc ID-urile șterse.
- După un `git pull` care aduce dependențe noi (ex. `@react-native-community/datetimepicker` pe mobil), rulează `npm install`, altfel typecheck-ul pe mobil pică. Dacă `npm install` modifică doar `"devOptional"` → `"dev"` în `package-lock.json`, e zgomot: `git checkout package-lock.json`.
- Supabase Auth (Free): SMTP-ul implicit trimite mailuri doar membrilor echipei proiectului, iar _leaked password protection_ e doar pe Pro. Notificarea la logarea de pe un dispozitiv nou nu există în Supabase: e construită în proiect (#103).
- Mailul la dispozitiv nou (#103): secretul din Vault (`notify_new_device_secret`) trebuie să fie identic cu `NOTIFY_WEBHOOK_SECRET` al funcției (altfel `401`), iar în Brevo blocarea IP-urilor necunoscute trebuie să fie oprită (altfel `502`). Răspunsurile se văd în `net._http_response`. Prima logare a unui cont și relogarea de pe un dispozitiv cunoscut nu trimit mail, intenționat.
- Integrarea Supabase–GitHub („Supabase Preview”) are **„Deploy to production” oprit** (09.12.2026): pornită, la fiecare merge în `main` aplică `config.toml` (scris pentru local: `site_url = localhost`, fără SMTP Brevo și fără șabloanele în română) peste setările Auth din producție. Setările Auth se fac în dashboard, migrațiile manual. Căile `content_path` din `config.toml` se scriu relativ la folderul `supabase/` (`./templates/…`).
- Abonarea Realtime nu recuperează modificările pierdute cât timp conexiunea a căzut: apar abia după o reîncărcare sau după pull-to-refresh.
- Statisticile „Finalizate azi / săptămâna” (`getCompletedTodayCount` / `getCompletedThisWeekCount` din `shared/src/stats.ts`) numără pe zi **UTC**, iar restul paginii Statistici pe ziua din România: o activitate finalizată luni la 01:30 intră la săptămâna trecută. Nereparat (vezi `docs/jurnal.md`, 2026-12-08).

## Unde am rămas

Actualizat 2026-12-14. Ultima versiune: v1.8.0 (11.12.2026): grupuri R8 (backend + API), securitatea conturilor, mailul la dispozitiv nou.

- Închise pe 14.12: #51 (documentația backend, PR #116), #99–#103 (securitate, verificate în producție). PR #117 (o linie de documentație pentru #100) așteaptă merge.
- R8 (grupuri): backendul e în producție, ambele teste RLS trec; lipsesc ecranele web (Tudor) și mobil (Andrei). Netestat: fluxul cu două conturi reale și Realtime pe activitățile de grup.
- O4 (#28): fișa `docs/testare/masurare-o4.md` are tabelele goale; măsurătorile web ↔ mobil (≤ 5 s) se fac cu Andrei și Tudor.
- Pe 17.12 (L3): #52 (scenariul demonstrației și prezentarea).

Istoricul sesiunilor: `docs/jurnal.md`.
