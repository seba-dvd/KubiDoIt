# Plan de testare – R1–R3

## Obiectiv și domeniu

Verificăm adăugarea (R1), ștergerea (R2) și cele 4 statusuri (R3).
Obiectivul O3: 100% din cazurile de status trec.

## Reguli verificate

- `manual_status` = `completed` → Complet, `canceled` → Anulat (câștigă mereu).
- Altfel, `acum > due_at` → Restant; în rest → Urmează.
- Exact la termen activitatea e încă Urmează; Restant apare la 1 ms după.
- Un termen invalid nu aruncă eroare: activitatea rămâne Urmează.
- Titlul: 1–200 caractere după eliminarea spațiilor de la capete. Termenul: obligatoriu, valid, poate fi în trecut.
- Ștergerea cere confirmare (dialog cu „Șterge” și „Anulează”).

## Medii

Chrome, Firefox (web, mod demo), Android și iOS (Expo Go, mod demo).

## Cazuri

| ID     | Caz                                   | Rezultat așteptat               | Nivel        |
| ------ | ------------------------------------- | ------------------------------- | ------------ |
| ST-01  | Fără status manual, termen în viitor  | Urmează                         | Vitest       |
| ST-02  | Fără status manual, termen trecut     | Restant                         | Vitest       |
| ST-03  | Termen exact acum                     | Urmează                         | Vitest       |
| ST-04  | Termen peste 1 ms                     | Urmează                         | Vitest       |
| ST-05  | Termen trecut cu 1 ms                 | Restant                         | Vitest       |
| ST-06  | Complet, termen în viitor             | Complet                         | Vitest       |
| ST-07  | Complet, termen trecut                | Complet                         | Vitest       |
| ST-08  | Anulat, termen în viitor              | Anulat                          | Vitest       |
| ST-09  | Anulat, termen trecut                 | Anulat                          | Vitest       |
| ST-10  | Termen cu fus orar +03:00             | se compară momentele, nu orele  | Vitest       |
| ST-11  | Termen invalid                        | Urmează, fără eroare            | Vitest       |
| ST-12  | `computeStatus` fără parametrul `now` | folosește ora curentă           | Vitest       |
| ST-13  | Activitate Urmează, termenul trece    | devine Restant fără reîncărcare | e2e + manual |
| ST-14  | Complet, apoi Reactivează             | Complet → Urmează               | e2e + manual |
| ST-15  | Anulează (status)                     | Anulat                          | e2e + manual |
| TR-01  | Marchează Complet                     | `completed_at` se completează   | Vitest       |
| TR-02  | Marchează Complet a doua oară         | se păstrează prima oră          | Vitest       |
| TR-03  | Anulează sau reactivează              | `completed_at` devine gol       | Vitest       |
| AD-01  | Adaugă cu titlu și termen valide      | apare în listă, titlul tăiat    | Vitest + e2e |
| AD-02  | Titlu gol sau doar spații             | „Titlul este obligatoriu.”      | Vitest + e2e |
| AD-03  | Titlu de 200 vs. 201 caractere        | 200 ok, 201 respins             | Vitest + e2e |
| AD-04  | Termen lipsă sau invalid              | „Alege un termen valid.”        | Vitest + e2e |
| AD-05  | Titlu și termen invalide              | ambele erori deodată            | Vitest       |
| AD-06  | Termen în trecut                      | se adaugă, status Restant       | Vitest + e2e |
| AD-07  | Reducerul adaugă o activitate         | apare la sfârșitul listei       | Vitest       |
| DEL-01 | Reducerul șterge după `id`            | celelalte rămân                 | Vitest       |
| DEL-02 | Șterge → Șterge (confirmare)          | dispare din listă               | e2e + manual |
| DEL-03 | Șterge → Anulează                     | rămâne în listă                 | e2e + manual |
| DEL-04 | Șterge → Esc (web)                    | rămâne în listă                 | e2e + manual |

## Rulare manuală

Se bifează ✔ / ✘, cu data și numele celui care a testat.

## Rulare manuală

Se bifează ✔ / ✘, cu data și numele celui care a testat.

| ID     | Chrome | Firefox | Android | iOS | Data       | Cine              |
| ------ | ------ | ------- | ------- | --- | ---------- | ----------------- |
| AD-01  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| AD-02  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| AD-04  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| AD-06  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-01  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-02  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-06  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-07  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-08  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-09  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-13  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-14  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| ST-15  | ✔      | ✔       | ✔       | ✔   | 03.11.2026 | Nicolescu Andreas |
| TR-01  | ✔      | ✔       | ✔       | ✔   | 04.11.2026 | Nicolescu Andreas |
| TR-03  | ✔      | ✔       | ✔       | ✔   | 04.11.2026 | Nicolescu Andreas |
| DEL-02 | ✔      | ✔       | ✔       | ✔   | 04.11.2026 | Nicolescu Andreas |
| DEL-03 | ✔      | ✔       | ✔       | ✔   | 04.11.2026 | Nicolescu Andreas |
| DEL-04 | ✔      | ✔       | n/a     | n/a | 04.11.2026 | Nicolescu Andreas |

## Criteriu de acceptare

Toate cazurile ST-\* trec pe toate platformele (O3). Fiecare eroare devine un issue
cu template-ul „Raport de eroare”, atribuit celui care răspunde de zonă.
