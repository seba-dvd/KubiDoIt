# Măsurarea O4: sincronizarea web ↔ mobil

**Obiectiv (O4):** o modificare făcută pe web apare pe mobil în cel mult **5 secunde**, și invers.
**Issue:** #28 (M3.6) · **Data:** 15.12.2026 · **Participanți:** David, Andrei, Tudor
**Versiune:** `main` (commit `e5c844b`), proiectul Supabase `lhhubxcgsjnxcmzgthtv`

## Pregătire

1. Același cont de test, logat pe web (`npm run dev:web`) și pe telefon (Expo Go, `npm run dev:mobile`).
2. Ambele aplicații deschise pe lista de activități, fără pull-to-refresh manual.
3. Cronometru pornit în momentul apăsării butonului (Salvează / bifă / Șterge) și oprit când modificarea apare pe celălalt dispozitiv. Ideal: filmare cu ambele ecrane în cadru, timpii citiți din video.

## Rezultate

Timpii sunt în secunde. „OK” înseamnă ≤ 5 s. Timpii fiecărei încercări nu au fost notați în timpul testului; tabelul trece intervalul observat pentru toate încercările.

### Web → mobil

| Operație         | Interval observat | Maxim | OK? |
| ---------------- | ----------------- | ----- | --- |
| Adăugare         | 3–5               | 5     | da  |
| Schimbare status | 3–5               | 5     | da  |
| Ștergere         | 3–5               | 5     | da  |

### Mobil → web

| Operație         | Interval observat | Maxim | OK? |
| ---------------- | ----------------- | ----- | --- |
| Adăugare         | 3–5               | 5     | da  |
| Schimbare status | 3–5               | 5     | da  |
| Ștergere         | 3–5               | 5     | da  |

## Concluzie

- O4 îndeplinit: **da**. Toate modificările au apărut pe celălalt dispozitiv în 3–5 s, în ambele direcții.
- Observații: marja față de limită e mică (maximul observat atinge pragul de 5 s); la o rețea mai lentă, O4 poate fi depășit. Timpii individuali nu au fost notați, deci tabelul nu arată media.

## Limite cunoscute

- Dacă conexiunea Realtime cade, modificările pierdute apar abia după reîncărcare sau pull-to-refresh (nu se recuperează automat).
- Supabase Realtime nu aplică RLS evenimentelor DELETE: abonații primesc ID-urile șterse, nu și conținutul.
