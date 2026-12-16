# Schema bazei de date

Document de specificații pentru livrabilul L1. Responsabil: Pilat David.
Sursa de adevăr sunt migrațiile din [`supabase/migrations/`](../supabase/migrations/), aplicate în ordinea numelor; documentul le explică. Verificat cu baza din producție (proiectul `lhhubxcgsjnxcmzgthtv`) la 14.12.2026: aceleași 5 migrații, 6 tabele în `public`, toate cu RLS.

## Diagrama entitate–relație

```mermaid
erDiagram
  AUTH_USERS ||--o{ TASKS : "deține"
  AUTH_USERS ||--o{ CATEGORIES : "creează (personalizate)"
  AUTH_USERS ||--|| PROFILES : "are"
  AUTH_USERS ||--o{ GROUPS : "deține (owner)"
  AUTH_USERS ||--o{ KNOWN_DEVICES : "se conectează de pe"
  PROFILES ||--o{ GROUP_MEMBERS : "e membru"
  GROUPS ||--o{ GROUP_MEMBERS : "are membri"
  GROUPS |o--o{ TASKS : "conține (R8)"
  CATEGORIES |o--o{ TASKS : "clasifică"

  AUTH_USERS {
    uuid id PK
    text email
  }
  CATEGORIES {
    uuid id PK
    uuid user_id FK "NULL = predefinită"
    text name "1–40 caractere"
    text color "#RRGGBB"
    timestamptz created_at
  }
  TASKS {
    uuid id PK
    uuid user_id FK "autorul, implicit auth.uid()"
    uuid category_id FK "opțional"
    uuid group_id FK "opțional, R8"
    text title "1–200 caractere"
    text description "opțional, max. 2000"
    timestamptz due_at "termenul"
    text manual_status "NULL, completed, canceled"
    boolean is_critical "R6"
    timestamptz completed_at "R7, setat de trigger"
    timestamptz created_at
    timestamptz updated_at "setat de trigger"
  }
  PROFILES {
    uuid id PK "= auth.users.id"
    text display_name "1–60 caractere"
    text email
    timestamptz created_at
  }
  GROUPS {
    uuid id PK
    text name "1–60 caractere"
    uuid owner_id FK
    text invite_code "10 caractere hex, unic"
    timestamptz created_at
  }
  GROUP_MEMBERS {
    uuid group_id PK
    uuid user_id PK
    text role "owner, member"
    timestamptz joined_at
  }
  KNOWN_DEVICES {
    uuid id PK
    uuid user_id FK
    text device_hash "sha256(user agent)"
    text user_agent
    timestamptz first_seen_at
    timestamptz last_seen_at
  }
```

`auth.users` este tabelul gestionat de Supabase Auth.

## Tabele

### `public.categories` (R4)

| Coloană      | Tip           | Reguli                                                                      |
| ------------ | ------------- | --------------------------------------------------------------------------- |
| `id`         | `uuid`        | cheie primară, `gen_random_uuid()`                                          |
| `user_id`    | `uuid`        | `NULL` = categorie predefinită; altfel proprietarul (implicit `auth.uid()`) |
| `name`       | `text`        | 1–40 caractere, unic per utilizator (`unique nulls not distinct`)           |
| `color`      | `text`        | opțional, format `#RRGGBB`                                                  |
| `created_at` | `timestamptz` | `now()`                                                                     |

Categoriile predefinite sunt create de migrație, cu ID-uri fixe: **Muncă** (`…0001`), **Școală** (`…0002`), **Sală** (`…0003`).

### `public.tasks` (R1–R3, R6, R7)

| Coloană         | Tip           | Reguli                                                                     |
| --------------- | ------------- | -------------------------------------------------------------------------- |
| `id`            | `uuid`        | cheie primară                                                              |
| `user_id`       | `uuid`        | obligatoriu, implicit `auth.uid()`; ștergerea contului șterge activitățile |
| `category_id`   | `uuid`        | opțional; ștergerea categoriei lasă activitatea fără categorie             |
| `group_id`      | `uuid`        | opțional (R8); ștergerea grupului lasă activitatea autorului, ca personală |
| `title`         | `text`        | 1–200 caractere (fără spațiile de la capete)                               |
| `description`   | `text`        | opțional, max. 2000 caractere                                              |
| `due_at`        | `timestamptz` | obligatoriu; termenul folosit de `computeStatus()`                         |
| `manual_status` | `text`        | `NULL`, `'completed'` sau `'canceled'`                                     |
| `is_critical`   | `boolean`     | implicit `false`; activitate „Critic”, primește reminder (R6)              |
| `completed_at`  | `timestamptz` | momentul finalizării, pentru statistici pe zi / săptămână (R7)             |
| `created_at`    | `timestamptz` | `now()`                                                                    |
| `updated_at`    | `timestamptz` | actualizat automat                                                         |

Indecși: `(user_id, due_at)` pentru lista sortată după termen, `category_id` pentru filtrare, `group_id` pentru activitățile de grup.

**De ce nu există coloana `status`:** Restant / Urmează depind de ora curentă, deci o valoare salvată ar deveni greșită fără nicio scriere. Se salvează doar statusul manual; statusul afișat îl calculează `computeStatus()` din `@kubidoit/shared`.

## Trigger `tasks_before_write`

Rulează înainte de fiecare `INSERT` / `UPDATE` pe `tasks`:

- `updated_at` primește `now()`;
- dacă `manual_status` devine `completed`, `completed_at` primește `now()` (se păstrează la actualizările ulterioare);
- dacă activitatea nu mai e `completed` (anulată sau reactivată), `completed_at` devine `NULL`.

Funcția are `search_path` gol, ca să nu poată fi păcălită cu obiecte din alte scheme.

## Securitate: drepturi și Row Level Security

- Rolul `anon` nu are niciun drept pe tabele. Rolul `authenticated` are doar `SELECT`, `INSERT`, `UPDATE` și `DELETE`.
- RLS este activat pe toate cele 6 tabele din `public`. Politicile folosesc `(select auth.uid())`, varianta recomandată de Supabase pentru performanță.
- `groups`, `group_members` și `known_devices` nu au drept de `INSERT` pentru `authenticated`: se scriu doar prin funcții `security definer` (RPC-urile de grup, respectiv trigger-ul de logare).

| Tabel           | Operație                 | Cine are voie                                                                                                                                 |
| --------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `categories`    | SELECT                   | categoriile predefinite + ale utilizatorului                                                                                                  |
| `categories`    | INSERT / UPDATE / DELETE | doar ale utilizatorului (cele predefinite nu pot fi modificate)                                                                               |
| `tasks`         | SELECT / UPDATE / DELETE | activitățile proprii și cele din grupurile din care face parte                                                                                |
| `tasks`         | INSERT                   | activități proprii, personale sau într-un grup al lui; `category_id` trebuie să fie vizibilă (pe activitățile de grup, doar cele predefinite) |
| `profiles`      | SELECT                   | profilul propriu și ale colegilor de grup                                                                                                     |
| `profiles`      | UPDATE                   | doar profilul propriu (`display_name`)                                                                                                        |
| `groups`        | SELECT                   | membrii grupului                                                                                                                              |
| `groups`        | UPDATE / DELETE          | doar proprietarul                                                                                                                             |
| `group_members` | SELECT                   | membrii aceluiași grup                                                                                                                        |
| `group_members` | DELETE                   | membrul însuși (iese din grup) sau proprietarul (scoate pe altcineva)                                                                         |
| `known_devices` | SELECT                   | doar dispozitivele proprii; nimeni nu scrie direct                                                                                            |

Verificarea categoriei este necesară pentru că cheile străine ignoră RLS: fără ea, cineva ar putea lega o activitate de categoria personală a altui utilizator.

## Realtime (R5)

Tabelul `tasks` este adăugat în publicația `supabase_realtime`. Clienții se abonează la `postgres_changes` (`subscribeToTasks()` din `shared/src/api/realtime.ts`), iar RLS se aplică evenimentelor `INSERT` / `UPDATE`: fiecare utilizator primește doar modificările activităților pe care le poate vedea (ale lui și ale grupurilor lui). La `DELETE`, Supabase trimite doar cheia primară și **nu aplică RLS**: toți abonații primesc ID-ul activității șterse (fără conținut). Clientul elimină activitatea după `id` sau reîncarcă lista.

Limită cunoscută: abonarea nu recuperează modificările pierdute cât timp conexiunea a căzut; ele apar după o reîncărcare sau după pull-to-refresh.

## Aplicarea migrației

În ordinea numelor fișierelor, prin una dintre metode:

- **SQL Editor:** _SQL Editor → New query_, lipești conținutul fișierului, _Run_;
- **Supabase CLI:** `npx supabase login`, `npx supabase link --project-ref <id-proiect>`, `npx supabase db push --remote`.

Din Supabase CLI 3, comenzile `db` și `gen` țintesc implicit baza locală din Docker; `--remote` le trimite la proiectul legat.

După aplicare, tipurile TypeScript se generează cu (în Git Bash; în PowerShell 5, `>` poate scrie fișierul în UTF-16):

```bash
npx supabase gen types --remote > shared/src/database.types.ts
```

## Testul RLS

Sunt trei teste, câte unul pentru fiecare grup de tabele:

| Fișier                                                             | Ce acoperă                                                     |
| ------------------------------------------------------------------ | -------------------------------------------------------------- |
| [`rls_tasks.sql`](../supabase/tests/rls_tasks.sql)                 | `tasks` și `categories` (doi utilizatori, A și B, plus `anon`) |
| [`rls_groups.sql`](../supabase/tests/rls_groups.sql)               | grupurile R8 (trei utilizatori, vezi mai jos)                  |
| [`rls_known_devices.sql`](../supabase/tests/rls_known_devices.sql) | dispozitivele cunoscute și decizia de trimitere a mailului     |

Primul test își creează singur doi utilizatori, A și B, acționează pe rând ca fiecare dintre ei și ca `anon`, iar la final face `rollback`, deci în bază nu rămâne nimic. Fiecare verificare este un `assert`: dacă una pică, rularea se oprește cu mesajul ei.

Se rulează după fiecare migrație care schimbă politicile, prin una dintre metode:

- **SQL Editor:** lipești tot fișierul și apeși _Run_. Toate verificările trec dacă apare „Success. No rows returned”.
- **Supabase CLI:** `npx supabase db query --remote -f supabase/tests/rls_tasks.sql` (la fel pentru celelalte două). Toate verificările trec dacă comanda se termină fără eroare.

Nu sunt teste pgTAP, deci nu se rulează cu `supabase test db`, și nu sunt în CI: se rulează manual.

### Ce verifică `rls_tasks.sql`

| Cine                      | Verificare                                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------- |
| A                         | își creează o activitate și o vede; `user_id` se completează singur din `auth.uid()`                |
| A                         | nu poate crea o activitate pe numele lui B și nici o categorie predefinită                          |
| B                         | nu vede activitatea lui A; UPDATE și DELETE pe ea ating 0 rânduri                                   |
| B                         | vede doar cele 3 categorii predefinite și nu le poate modifica sau șterge                           |
| A, după încercările lui B | activitatea e neatinsă; nu vede categoria personală a lui B                                         |
| A                         | poate folosi o categorie predefinită, dar nu pe cea a lui B (cheia străină ignoră RLS, politica nu) |
| B                         | își poate redenumi propria categorie (verificare pozitivă: RLS nu blochează tot)                    |
| A                         | nu poate modifica, șterge sau crea pe numele lui B o categorie a lui B                              |
| `anon`                    | `permission denied` la citirea din `tasks` și din `categories`                                      |

### Rezultate

| Data       | Proiect                        | Migrații                                                              | Rezultat                                                               |
| ---------- | ------------------------------ | --------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 03.11.2026 | KubiDoIt (cloud, eu-central-1) | `20261014120000_init_schema`                                          | toate verificările au trecut                                           |
| 19.11.2026 | KubiDoIt (cloud, eu-central-1) | `20261014120000_init_schema`, `20261119120000_revoke_rls_auto_enable` | toate verificările au trecut, inclusiv cele noi pentru categorii (#38) |
| 11.12.2026 | KubiDoIt (cloud, eu-central-1) | + `20261209120000_groups`                                             | `rls_groups.sql` și `rls_tasks.sql` au trecut (#111)                   |
| 11.12.2026 | KubiDoIt (cloud, eu-central-1) | + `20261211120000_known_devices`, `20261211130000_pg_net_schema`      | `rls_known_devices.sql` a trecut (#115)                                |

Ca verificare a testului însuși, o variantă cu o așteptare greșită intenționat (B vede 99 de activități) a picat cu mesajul `B vede activitatea lui A`, deci `assert`-urile sunt active. După fiecare rulare, baza a rămas fără utilizatori de test și fără activități, pentru că toate testele fac `rollback`.

## Security Advisor și Performance Advisor

Verificate prima dată la 19.11.2026 (#38), apoi la 14.12.2026, după toate cele 5 migrații.

| Advisor     | Rezultat                                                                                                                                        | Decizie                                                                                                                                                                                                                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Security    | `public.rls_auto_enable()` (SECURITY DEFINER) putea fi apelată de `anon` și `authenticated`                                                     | Rezolvat (19.11): funcția e creată de Supabase pentru event trigger-ul `ensure_rls`. Migrația `20261119120000_revoke_rls_auto_enable` scoate dreptul de execuție; trigger-ul funcționează în continuare.                                                                       |
| Security    | Extensia `pg_net` în schema `public`                                                                                                            | Rezolvat (11.12): migrația `20261211130000_pg_net_schema` o recreează în schema `extensions`.                                                                                                                                                                                  |
| Security    | 5 funcții SECURITY DEFINER apelabile de `authenticated`: `create_group`, `join_group`, `is_group_member`, `is_group_owner`, `shares_group_with` | Acceptat, intenționat: `create_group` și `join_group` sunt singura cale de a crea un grup sau de a intra într-unul; funcțiile `is_group_*` și `shares_group_with` evită recursivitatea RLS și spun doar dacă **utilizatorul curent** e într-un grup. `anon` nu le poate apela. |
| Security    | Leaked Password Protection Disabled                                                                                                             | Acceptat: verificarea parolelor compromise e disponibilă doar pe planul Pro. Compensat de regulile de parolă (#100).                                                                                                                                                           |
| Performance | Unused Index pe `categories`, `tasks` (inclusiv `tasks_group_id_idx`)                                                                           | Păstrați: indecșii pe `user_id`, `category_id` și `group_id` sunt cei recomandați pentru politicile RLS și apar nefolosiți doar pentru că baza are încă puține date.                                                                                                           |

## Migrațiile aplicate

În ordinea în care se aplică:

| Fișier                                      | Conținut                                                                    |
| ------------------------------------------- | --------------------------------------------------------------------------- |
| `20261014120000_init_schema.sql`            | tabelele `categories` și `tasks`, trigger-ul, drepturile, RLS, Realtime     |
| `20261119120000_revoke_rls_auto_enable.sql` | scoate dreptul de execuție pe `public.rls_auto_enable()` (Security Advisor) |
| `20261209120000_groups.sql`                 | grupuri (R8): `profiles`, `groups`, `group_members`, `tasks.group_id`, RLS  |
| `20261211120000_known_devices.sql`          | `known_devices`, trigger-ul pe `auth.sessions`, apelul prin `pg_net` (#103) |
| `20261211130000_pg_net_schema.sql`          | mută `pg_net` în schema `extensions` (Security Advisor)                     |

Toate sunt aplicate în producție (verificat cu `list_migrations` la 14.12.2026).

## Extensia pentru grupuri (R8, migrația 2)

Migrația `20261209120000_groups.sql` (#40), cu API-ul din `shared/src/api/groups.ts` (#41). Aplicată în producție la 11.12.2026 (#111). Ecranele pentru grupuri (web și mobil) nu sunt încă făcute.

- `profiles` (`id` = `auth.users.id`, `display_name`, `email`): creat de trigger-ul `on_auth_user_created` la înregistrare (nume implicit: partea din email dinaintea `@`); conturile existente sunt completate de migrație. Fiecare își vede profilul și pe ale colegilor de grup, și își poate schimba doar `display_name`.
- `groups` (`id`, `name`, `owner_id`, `invite_code`: 10 caractere hexazecimale aleatorii, unic). Grupul îl văd membrii; doar proprietarul îl redenumește sau îl șterge.
- `group_members` (`group_id`, `user_id` → `profiles`, `role`: `owner` / `member`; cheie primară compusă). Un membru poate ieși singur; proprietarul poate scoate pe oricine în afară de el (ca să plece, șterge grupul).
- Grupurile și membrii **nu** se scriu direct (fără drept de `INSERT`): doar prin RPC-urile `create_group(p_name)` și `join_group(p_invite_code)` (cod greșit → `invalid_invite_code`, `P0002`).
- `tasks.group_id` (opțional, `on delete set null`): la ștergerea grupului, activitățile rămân autorilor, ca personale.
- Funcțiile `is_group_member`, `is_group_owner`, `shares_group_with` sunt `security definer` (evită recursivitatea RLS pe `group_members`).
- Politicile pe `tasks` sunt înlocuite: o activitate e vizibilă, modificabilă și ștearsă de autor **și** de membrii grupului ei. Pe activitățile de grup se pot pune doar categoriile predefinite (o categorie personală nu e vizibilă celorlalți). Trigger-ul `tasks_guard_group` păstrează autorul (`user_id`) și lasă doar autorul să mute activitatea între personal și grupuri.
- Realtime: membrii grupului primesc modificările activităților de grup prin abonarea existentă la `tasks`. `group_members` **nu** e în publicație, pentru că Realtime nu aplică RLS la `DELETE`.

Testul: [`supabase/tests/rls_groups.sql`](../supabase/tests/rls_groups.sql), cu trei utilizatori (A creează grupul, B intră cu codul, C intră și iese), rulat la fel ca `rls_tasks.sql`. Se rulează **și** `rls_tasks.sql`, pentru că politicile pe `tasks` s-au schimbat. Ambele trec în producție (11.12.2026).

Neverificat încă: fluxul complet cu două conturi reale și sincronizarea în timp real a activităților de grup.

## Dispozitive cunoscute și mailul de conectare (#103)

Migrația `20261211120000_known_devices.sql` și Edge Function-ul [`notify-new-device`](../supabase/functions/notify-new-device/index.ts). Supabase nu are o notificare pentru logarea de pe un dispozitiv nou, așa că e construită în proiect:

1. Fiecare logare creează un rând în `auth.sessions`. Trigger-ul `on_auth_session_created` (`AFTER INSERT`) apelează `handle_new_session()`.
2. `register_device()` face `sha256` pe user agent și îl salvează în `known_devices` (sau actualizează `last_seen_at`). Întoarce `true` doar pentru un dispozitiv **nou** al unui cont care **mai avea** cel puțin unul: prima logare după înregistrare nu trimite mail.
3. Pentru un dispozitiv nou, `pg_net` face `POST` la Edge Function, cu emailul, user agent-ul, IP-ul și ora, plus antetul `x-webhook-secret`.
4. Funcția verifică secretul (comparație în timp constant) și trimite prin API-ul Brevo un mail în română: dispozitivul („Chrome pe Windows”), ora României, IP-ul și ce să facă utilizatorul dacă nu a fost el (resetarea parolei, #101).

Reguli de siguranță:

- orice eroare din trigger devine un avertisment în log și **nu blochează logarea**;
- adresa funcției și secretul comun stau în **Supabase Vault** (`notify_new_device_url`, `notify_new_device_secret`); cheia Brevo e secret al funcției (`BREVO_API_KEY`, `NOTIFY_WEBHOOK_SECRET`, `NOTIFY_FROM_EMAIL`). Nimic din ele nu e în repository și nu se folosește `service_role`;
- fără secretele din Vault, dispozitivele se înregistrează, dar nu pleacă niciun mail;
- secretul din Vault (`notify_new_device_secret`) trebuie să fie **identic** cu `NOTIFY_WEBHOOK_SECRET`; altfel funcția răspunde `401` și nu pleacă mailul. Se schimbă cu `vault.update_secret(...)`, nu cu `create_secret` (numele există deja);
- în Brevo, blocarea IP-urilor necunoscute (_Security → Authorised IPs_) trebuie să fie oprită: funcțiile Supabase nu au IP fix, iar cu blocarea pornită Brevo refuză mailul (funcția răspunde `502`);
- răspunsurile apelurilor se văd în `net._http_response` (`200 Sent`, `401 Unauthorized`, `502 Email failed`), iar eroarea de la Brevo în logurile funcției.
- la migrare, dispozitivele sesiunilor active au devenit cunoscute, ca să nu plece mailuri pentru dispozitive deja folosite.

Testul [`rls_known_devices.sql`](../supabase/tests/rls_known_devices.sql): prima logare fără mail, dispozitiv nou → mail, același dispozitiv → fără mail, B nu vede dispozitivele lui A, fără scriere directă, `anon` fără acces.

## Setările Supabase Auth (#98–#103)

Setările Auth se fac în dashboard (_Authentication_), **nu** din `config.toml`: integrarea Supabase–GitHub are „Deploy to production” oprit, pentru că `config.toml` e scris pentru baza locală. `config.toml` le reflectă doar pentru dezvoltarea locală.

| Setare                   | Valoare                                                                                                        | Issue     | Activă în producție                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------ |
| SMTP propriu             | Brevo (`smtp-relay.brevo.com:587`), plan gratuit, 300 de mailuri / zi; credențialele doar în dashboard         | #98       | da (08.12)                                             |
| Șabloanele de mail       | în română (`supabase/templates/`)                                                                              | #98       | da (08.12)                                             |
| Confirmarea emailului    | un cont nou se poate loga doar după linkul din mail (_Providers → Email → Confirm email_)                      | #99       | da (pornită la 14.12)                                  |
| Reguli de parolă         | minimum 8 caractere, cu litere mici, litere mari și cifre (`lower_upper_letters_digits`), verificate de server | #100      | da (testat direct pe API: `422 weak_password`, 14.12)  |
| Resetarea parolei        | `resetPasswordForEmail`; același răspuns, indiferent dacă adresa are cont                                      | #101      | da (verificat pe web și mobil, 14.12)                  |
| Redirect URLs            | `https://kubi-do-it.vercel.app/**`, `kubidoit://**`, `exp://**`                                                | #99, #101 | da (linkurile de resetare merg pe web și mobil, 14.12) |
| Notificări de securitate | mail la schimbarea parolei și a emailului; `double_confirm_changes` pornit                                     | #102      | da (verificat cu mail real, 14.12)                     |
| Mail la dispozitiv nou   | construit în proiect (secțiunea de mai sus)                                                                    | #103      | da (primul mail trimis la 14.12)                       |
