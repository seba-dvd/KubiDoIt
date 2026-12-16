# Măsurarea O4: sincronizarea web ↔ mobil

**Obiectiv (O4):** o modificare făcută pe web apare pe mobil în cel mult **5 secunde**, și invers.
**Issue:** #28 (M3.6) · **Data:** 03.12.2026 · **Participanți:** David, Andrei, Tudor
**Versiune:** `feature/david-backend` (commit `820093a`), proiectul Supabase `lhhubxcgsjnxcmzgthtv`

## Pregătire

1. Același cont de test, logat pe web (`npm run dev:web`) și pe telefon (Expo Go, `npm run dev:mobile`).
2. Ambele aplicații deschise pe lista de activități, fără pull-to-refresh manual.
3. Cronometru pornit în momentul apăsării butonului (Salvează / bifă / Șterge) și oprit când modificarea apare pe celălalt dispozitiv. Ideal: filmare cu ambele ecrane în cadru, timpii citiți din video.

## Rezultate

Timpii sunt în secunde. „OK” înseamnă ≤ 5 s.

### Web → mobil

| Operație         | Încercarea 1 | 2   | 3   | 4   | 5   | Maxim | OK? |
| ---------------- | ------------ | --- | --- | --- | --- | ----- | --- |
| Adăugare         |              |     |     |     |     |       |     |
| Schimbare status |              |     |     |     |     |       |     |
| Ștergere         |              |     |     |     |     |       |     |

### Mobil → web

| Operație         | Încercarea 1 | 2   | 3   | 4   | 5   | Maxim | OK? |
| ---------------- | ------------ | --- | --- | --- | --- | ----- | --- |
| Adăugare         |              |     |     |     |     |       |     |
| Schimbare status |              |     |     |     |     |       |     |
| Ștergere         |              |     |     |     |     |       |     |

## Concluzie

- O4 îndeplinit: _da / nu_
- Observații (rețea, întârzieri, erori în consolă):

## Limite cunoscute

- Dacă conexiunea Realtime cade, modificările pierdute apar abia după reîncărcare sau pull-to-refresh (nu se recuperează automat).
- Supabase Realtime nu aplică RLS evenimentelor DELETE: abonații primesc ID-urile șterse, nu și conținutul.
