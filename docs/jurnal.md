# Jurnal – KubiDoIt

## 2026-11-24 — Primul context salvat și evaluarea stării

**Obiectiv:** să notez unde e proiectul față de plan și ce trebuie corectat întâi.
**Făcut:**

- Am comparat codul de pe `main` (v1.6.0) cu `docs/plan-proiect.md` → R1–R3 merg pe web și mobil, dar pe date mock; autentificarea și sincronizarea (R5) nu sunt legate.
- Am verificat folosirea API-ului din `shared/src/api/` → nu e apelat nicăieri în `web/src` sau `mobile/app`.
- Am verificat CI-ul → `verify` rulează lint, typecheck, teste și format; deploy-ul pe Vercel nu așteaptă `verify`.

**A picat / abandonat:**

- Termenele din 05.11 (autentificare) și 19.11 (L2) — depășite; întârzierea nu e notată în plan.

**Decizii:** niciuna nouă.
**Următorul pas:** legarea web-ului de Supabase în `TasksProvider.tsx` (autentificare + `listTasks/createTask/deleteTask/setTaskStatus`).
**Conversație:** —

## 2026-12-02 — Sincronizare Realtime în aplicații și issue-uri de securitate

**Obiectiv:** să termin #28 (Realtime, termen 03.12) și să planific îmbunătățiri de securitate.
**Făcut:**

- Am legat `subscribeToTasks()` în `TasksProvider` pe web și pe mobil → commit `820093a` pe `feature/david-backend`; lint, typecheck și 103/103 teste trec.
- Am creat `web/.env` și `mobile/.env` (URL + cheia publică, ignorate de git) → aplicațiile rulează local pe Supabase, nu în demo.
- Am creat issue-urile #98–#103 (eticheta `securitate`, sub-issue-uri ale #5): SMTP propriu, confirmare email, parole de minim 8 caractere cu literă mică/mare și cifră, „Am uitat parola”, notificări la schimbarea parolei/emailului, mail la dispozitiv nou.

**A picat / abandonat:**

- `npm test` din VS Code pica la toate suitele (`reading 'config'`) — cauza e calea cu `c:\` mic; `npm ci` și Node 24 n-au ajutat. Rulat din `C:\` trece.
- Verificarea parolelor scurse (HaveIBeenPwned) — doar pe planul Pro.

**Decizii:** notificarea la dispozitiv nou se construiește de noi (Supabase nu o are); implementarea propusă în #103 e de validat înainte de cod.
**Următorul pas:** măsurarea O4 pe 03.12, timpii în `docs/testare/`, PR cu `Closes #28`.
**Conversație:** —

## 2026-12-08 — Statistici web: verificare, „De la început” anulat, kitul local recuperat

**Obiectiv:** să verific codul paginii Statistici de pe web și să adaug o statistică „all time” a utilizatorului.
**Făcut:**

- Verificarea `web/src/pages/StatsPage.tsx` + `shared/src/stats.ts` / `periods.ts` → pagina e corectă, cu o excepție: `getCompletedTodayCount` / `getCompletedThisWeekCount` numără pe zi UTC, restul paginii pe ziua din România.
- Plan aprobat și implementat pe `feature/stats-all-time`: numărătorile pe ora României (`getPeriodDays` + `romanianDay`), `getAllTimeStats(tasks, now)` → `{ total, completed, canceled, rate, since }`, `formatRomanianDate`, secțiunea „De la început” (3 carduri: create / finalizate / rată + „Din <data primei activități>”) → lint, typecheck, 107/107 teste trec.
- `git pull` pe `main` (v1.7.0 + PR #106) a șters de pe disc kitul Claude Code local; recuperat din `f145ca6`, `.claude/settings.json` adăugat în `.git/info/exclude`.

**A picat / abandonat:**

- Toată implementarea de statistici — anulată la cererea mea (`git restore`, ramura ștearsă, fără commit). Bug-ul de fus orar rămâne pe `main`.
- Fast-forward-ul `feature/david-backend` → `main` a șters din nou kitul; recuperat la fel (capcana e în `CLAUDE.md`).

**Decizii:** kitul rămâne doar local, prin `.git/info/exclude`, nu prin `.gitignore` (eu).
**Următorul pas:** măsurarea O4 (web ↔ mobil, ≤ 5 s) și completarea `docs/testare/masurare-o4.md`.
**Conversație:** —

## 2026-12-11 — Grupuri R8: backend în producție, #40 și #41 închise

**Obiectiv:** să termin backend-ul și API-ul comun pentru grupuri (#40, #41).
**Făcut:**

- Pe `feature/grupuri-r8`: migrația `20261209120000_groups.sql` + testul `supabase/tests/rls_groups.sql` (`586a8b5`), API-ul și validarea din `shared/` (`fdafe5d`) → lint, typecheck și 137/137 teste trec.
- Rulare de probă în producție: migrația + testul RLS într-o tranzacție cu rollback → trece, nimic schimbat.
- `npx supabase db push --remote` → migrația aplicată; `rls_groups.sql` și `rls_tasks.sql` trec pe producție.
- PR #111 (`Closes #40`, `Closes #41`), `verify` verde → merge `31f0438`; raportul verificării e comentariu pe #111.
- Supabase Advisors: doar avertismente așteptate (funcțiile `security definer` apelabile de utilizatorii autentificați, _leaked password protection_ doar pe Pro).

**A picat / abandonat:**

- Prima rulare cu `--yes` pe producție a fost blocată de verificarea de permisiuni din Claude Code; a mers după aprobarea mea explicită.

**Decizii:** R8 intră în proiect; PR-ul a mers din `feature/grupuri-r8`, nu din `feature/david-backend` (eu).
**Următorul pas:** ecranele de grup pe web și mobil (Tudor, Andrei), apoi testul cu două conturi reale; versiunea v1.8.0.
**Conversație:** —
