# Arhitectura KubiDoIt

Document de specificații pentru livrabilul L1. Responsabil: Pilat David.

## Privire de ansamblu

KubiDoIt are două aplicații client, web și mobil, care folosesc același backend Supabase. Logica comună (tipuri, calculul statusului, etichete, culori) stă într-un singur pachet, `@kubidoit/shared`, importat de ambele aplicații.

```mermaid
flowchart LR
  subgraph Clienți
    WEB["@kubidoit/web<br/>React 19 + Vite<br/>React Router 7"]
    MOB["@kubidoit/mobile<br/>Expo SDK 58 + Expo Router<br/>React Native Paper"]
  end
  SHARED["@kubidoit/shared<br/>tipuri, computeStatus(),<br/>API Supabase, mock"]
  subgraph Supabase["Supabase (Frankfurt, plan Free)"]
    AUTH[Auth<br/>email + parolă]
    API[REST API<br/>PostgREST]
    RT[Realtime]
    DB[(PostgreSQL<br/>+ Row Level Security)]
    FN[Edge Function<br/>notify-new-device]
  end
  BREVO[Brevo<br/>SMTP + API email]
  WEB --> SHARED
  MOB --> SHARED
  WEB -- "cheia anon + JWT" --> AUTH & API & RT
  MOB -- "cheia anon + JWT" --> AUTH & API & RT
  API --> DB
  RT --> DB
  DB -- "pg_net, la dispozitiv nou" --> FN
  FN --> BREVO
  AUTH -- "SMTP: confirmare, resetare,<br/>notificări de securitate" --> BREVO
  WEB -. publicare .-> VERCEL[Vercel]
  MOB -. "Expo Go / APK (EAS Build)" .-> PHONE[Android / iOS]
```

## Pachetele din monorepo

Monorepo cu npm workspaces; `npm install` din rădăcină instalează tot.

| Pachet             | Folder      | Conținut                                                                                                                                                                                                       |
| ------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@kubidoit/shared` | `shared/`   | TypeScript pur, fără React și fără API-uri DOM / React Native. Fără pas de build: aplicațiile importă direct sursa (`src/index.ts`). Testele Vitest stau lângă cod (`*.test.ts`).                              |
| `@kubidoit/web`    | `web/`      | Vite, React 19, React Router 7. Pagini: Login, Tasks, Stats. Clientul Supabase: `src/lib/supabase.ts`.                                                                                                         |
| `@kubidoit/mobile` | `mobile/`   | Expo SDK 58, Expo Router (ecranele în `app/`), React Native Paper. Tab-uri: Activități, Statistici, Profil. Clientul Supabase: `lib/supabase.ts`.                                                              |
| –                  | `supabase/` | `config.toml` (doar pentru baza locală), migrațiile SQL aplicate în ordinea numelor, testele RLS (`tests/`), Edge Function-ul `notify-new-device` (`functions/`), șabloanele de mail în română (`templates/`). |

Reguli:

- Logica folosită de ambele aplicații se scrie **o singură dată**, în `shared/`.
- `shared/` nu importă React: hook-urile și componentele rămân în fiecare aplicație.
- Web și mobil ar trebui să folosească **aceeași versiune de React**, cea cerută de Expo SDK 58. Acum `web/` are 19.2.3, iar `mobile/` 19.3.0, deci npm instalează două copii; nu e o problemă cât timp `shared/` nu conține hook-uri, dar versiunile trebuie aliniate înainte de orice cod React comun.

## Logica statusurilor (R3)

```mermaid
flowchart TD
  A[Activitate] --> B{manual_status?}
  B -- completed --> C[Complet]
  B -- canceled --> D[Anulat]
  B -- "null" --> E{"acum > due_at?"}
  E -- da --> F[Restant]
  E -- nu --> G[Urmează]
```

- Implementată o singură dată: `computeStatus(task, now)` în `shared/src/status.ts`, acoperită de teste.
- În baza de date se salvează doar statusul manual (`completed` / `canceled`). **Restant** și **Urmează** se calculează mereu în client, pentru că se schimbă odată cu trecerea timpului.
- Aplicațiile recalculează statusurile periodic (de exemplu la 30 de secunde), ca o activitate să devină „Restant” fără reîncărcarea paginii.

## Fluxul datelor

1. **Mod demo:** fără `.env`, aplicațiile pornesc cu date mock din `shared/` și păstrează modificările doar în memorie.
2. **Cu Supabase (din v1.7.0):**
   - utilizatorul se autentifică prin Supabase Auth (email + parolă, cu confirmarea emailului și resetarea parolei), iar sesiunea se păstrează local (`localStorage` pe web, `expo-sqlite/localStorage` pe mobil);
   - citirile și scrierile merg prin REST API cu JWT-ul utilizatorului, iar RLS limitează fiecare cerere la datele lui;
   - funcțiile de acces la date stau în `shared/src/api/` (`tasks`, `categories`, `realtime`, `auth`, `groups`) și primesc clientul Supabase ca parametru, ca să nu fie scrise de două ori;
   - filtrarea și gruparea activităților pe categorii (R4) sunt funcții pure în `shared/src/categories.ts`, folosite la fel pe web și pe mobil;
   - pentru sincronizare (R5, O4 ≤ 5 s), fiecare aplicație se abonează prin `subscribeToTasks()` la `postgres_changes` pe tabelul `tasks` și își actualizează lista la fiecare eveniment;
   - grupurile (R8) se creează și se folosesc doar prin RPC-urile `create_group` și `join_group`; activitățile de grup sunt rânduri obișnuite din `tasks`, cu `group_id`.

## Securitate

- În aplicații ajunge doar cheia **anon / publishable**. E publică prin natura ei; datele sunt protejate de **Row Level Security**.
- Cheia **service_role / secret** nu se folosește în aplicații și nu apare în niciun fișier din repository.
- Toate tabelele au RLS activat; politicile sunt descrise în [schema-bd.md](schema-bd.md).
- Rolul `anon` nu are drepturi pe tabele: fără autentificare nu se poate citi nimic.
- Fișierele `.env` sunt în `.gitignore`; fiecare membru le creează din `.env.example`.
- Funcțiile `security definer` au `search_path` gol; cele care nu trebuie apelate din API au dreptul de execuție scos.
- Autentificare (#98–#103): SMTP propriu (Brevo), confirmarea emailului, reguli de parolă verificate de server, resetarea parolei fără a dezvălui dacă adresa există, mail la schimbarea parolei sau a emailului și la logarea de pe un dispozitiv nou. Secretele (SMTP, cheia Brevo, secretul webhook-ului) stau doar în Supabase (dashboard, secretele funcției, Vault).
- Security Advisor: fără avertismente nerezolvate în afară de cele acceptate, descrise în [schema-bd.md](schema-bd.md#security-advisor-și-performance-advisor).

## Variabile de mediu

| Aplicație | Fișier        | Variabile                                                   |
| --------- | ------------- | ----------------------------------------------------------- |
| Web       | `web/.env`    | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`               |
| Mobil     | `mobile/.env` | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` |

Pe Vercel, variabilele web se setează în _Project Settings → Environment Variables_.

## Calitate și integrare continuă

- `npm run lint` (ESLint, o singură configurație pentru tot monorepo-ul), `npm run typecheck` (TypeScript în fiecare pachet), `npm test` (Vitest), `npm run format` (Prettier).
- GitHub Actions (`.github/workflows/ci.yml`) rulează pe fiecare Pull Request jobul `verify`: lint, verificarea formatării, typecheck, teste și build-ul web. `main` e protejat: se intră doar prin PR cu `verify` verde.
- Testele RLS (`supabase/tests/`) nu sunt în CI: se rulează manual pe proiect după fiecare migrație.

## Publicare

- **Web:** Vercel, la https://kubi-do-it.vercel.app, cu _Root Directory_ `web/`. Publicarea pornește din GitHub Actions (`.github/workflows/deploy-web.yml`) la fiecare push în `main`, cu token-ul proprietarului contului Vercel: pe planul Hobby, Vercel nu publică din Git commit-urile altor autori, de aceea publicarea automată din Git e oprită în `web/vercel.json`. Variabilele `VITE_SUPABASE_URL` și `VITE_SUPABASE_ANON_KEY` se setează în Vercel (_Project Settings → Environment Variables_, mediul Production); fără ele, build-ul publicat rulează în mod demo (așa era la 14.12.2026). Publicarea nu așteaptă jobul `verify`. `web/vercel.json` trimite toate rutele la `index.html` (rutare în client).
- **Mobil:** Expo Go pentru testare; APK Android prin EAS Build (profil `preview`, `buildType: apk`). Publicarea în magazine nu face parte din proiect.
