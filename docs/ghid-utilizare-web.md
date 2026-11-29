# Ghid de utilizare pentru aplicația web

Ai multe de făcut și termene care se apropie? KubiDoIt le adună într-un singur loc, pe categorii, te anunță când se apropie ceva important și îți arată cât ai terminat. Ghidul descrie aplicația web, pe care o găsești la https://kubi-do-it.vercel.app.

## Cuprins

- [Deschiderea aplicației](#deschiderea-aplicației)
- [Contul](#contul)
- [Activitățile](#activitățile)
- [Statusurile](#statusurile)
- [Categoriile](#categoriile)
- [Activitățile critice și notificările](#activitățile-critice-și-notificările)
- [Statisticile](#statisticile)
- [Pe telefon](#pe-telefon)
- [Probleme frecvente](#probleme-frecvente)

## Deschiderea aplicației

Deschide https://kubi-do-it.vercel.app în Chrome, Edge, Firefox sau Safari, pe calculator sau pe telefon. Nu trebuie instalat nimic.

Activitățile se salvează în contul tău, așa că le vezi pe orice dispozitiv pe care te conectezi cu același cont.

În bara de sus sunt trei pagini: **Activități**, **Statistici** și **Cont**.

Dacă vrei să rulezi aplicația pe calculatorul tău ca dezvoltator, pașii sunt în secțiunea [Instalare și rulare](../README.md#instalare-și-rulare) din README.

## Contul

### Autentificarea

Prima pagină este **Autentificare**. Introdu emailul și parola, apoi apasă **Autentificare**. Dacă datele sunt greșite, apare mesajul „Email sau parolă greșită.”

Rămâi conectat și după ce închizi browserul, până apeși **Deconectare**.

![Pagina Autentificare](capturi/web/01-autentificare.png)

### Crearea unui cont

1. Pe pagina **Autentificare**, apasă **Înregistrare**, sub întrebarea „Nu ai cont?”.
2. Completează **Email**, **Parolă** și **Confirmă parola**. Parola trebuie să aibă cel puțin 6 caractere.
3. Apasă **Creează cont**. Ești conectat imediat și ajungi la activități. Nu trebuie să confirmi emailul.

Iconița cu ochi din câmpul de parolă arată sau ascunde parola. Dacă un câmp e completat greșit, mesajul apare sub el. De exemplu, „Există deja un cont cu acest email.” înseamnă că te poți autentifica direct.

![Pagina Înregistrare](capturi/web/02-inregistrare.png)

### Pagina Cont și deconectarea

Pe pagina **Cont** vezi emailul cu care ești conectat și versiunea aplicației, de care ai nevoie când raportezi o problemă. Butonul **Deconectare** te scoate din cont și te duce la pagina **Autentificare**.

Fiecare cont vede doar activitățile și categoriile lui.

![Pagina Cont](capturi/web/03-cont.png)

## Activitățile

### Adăugarea unei activități

Formularul e în partea de sus a paginii **Activități**.

| Câmp                | Ce completezi                                                     |
| ------------------- | ----------------------------------------------------------------- |
| **Activitate nouă** | titlul, obligatoriu, cel mult 200 de caractere                    |
| **Categorie**       | opțional, implicit „Fără categorie”                               |
| **Termen**          | data și ora, implicit mâine la 12:00                              |
| **Critic**          | dacă îl pornești, primești un reminder cu o oră înainte de termen |

Apasă **Adaugă**. Activitatea apare în listă, iar formularul se golește. Dacă salvarea nu reușește, de exemplu când nu ai internet, apare un mesaj și ce ai scris rămâne în formular.

![Pagina Activități, cu formularul completat și lista de activități](capturi/web/04-activitati.png)

### Lista de activități

Fiecare activitate apare pe un card cu titlul, termenul și statusul. Dacă are o categorie sau e critică, cardul are și etichetele respective. Bordura din stânga are culoarea statusului.

Primele în listă sunt activitățile restante, apoi cele care urmează, cele complete și cele anulate. Dintre activitățile cu același status, prima e cea cu termenul cel mai apropiat.

Butoanele **Toate**, **Restant**, **Urmează**, **Complet** și **Anulat** de deasupra listei arată câte activități are fiecare status. Un clic pe unul dintre ele filtrează lista.

### Ștergerea

Butonul **Șterge** elimină activitatea pe loc. Ștergerea nu se poate anula.

## Statusurile

Fiecare activitate are unul din patru statusuri, iar fiecare status are aceeași culoare în toată aplicația.

| Status      | Culoare  | Când                                                         |
| ----------- | -------- | ------------------------------------------------------------ |
| **Restant** | roșu     | termenul a trecut, iar activitatea nu e completă sau anulată |
| **Urmează** | albastru | termenul nu a trecut încă                                    |
| **Complet** | verde    | ai apăsat **Complet**                                        |
| **Anulat**  | gri      | ai apăsat **Anulează**                                       |

**Urmează** și **Restant** se schimbă singure. Când trece termenul, activitatea devine **Restant** în cel mult 30 de secunde, fără să reîncarci pagina.

**Complet** și **Anulat** le alegi tu, cu butoanele de pe card. O activitate completă sau anulată are butonul **Reactivează**, care o readuce la **Urmează** sau **Restant**, în funcție de termen.

## Categoriile

O activitate poate avea o categorie. Categoriile **Muncă**, **Școală** și **Sală** există pentru toți utilizatorii. Poți adăuga și categorii proprii, pe care le vezi doar tu.

### Filtrarea și gruparea

Sub formular, la **Categorii**, apasă pe una sau mai multe categorii. Lista păstrează doar activitățile din ele, iar categoriile alese sunt marcate cu ✓. **Resetează** anulează selecția. Rândul de dedesubt arată câte categorii ai ales și câte activități se văd.

Filtrul de status se aplică peste cel de categorii. Numerele de pe butoanele de status numără doar activitățile din categoriile alese.

Comutatorul **Grupează pe categorii** împarte lista în câte o secțiune pentru fiecare categorie, cu numărul de activități. Secțiunea „Fără categorie” e ultima.

Filtrele și gruparea se resetează când reîncarci pagina.

![Lista filtrată pe două categorii și grupată pe categorii](capturi/web/05-categorii.png)

### Categorie nouă

1. Apasă **+ categorie nouă**, la capătul rândului de categorii.
2. Scrie numele, de cel mult 40 de caractere, și apasă **Salvează**.

Nu poți avea două categorii cu același nume. Literele mari și diacriticele nu contează, așa că „munca” nu se poate adăuga, pentru că există deja „Muncă”. Fereastra se închide cu **Renunță** sau cu tasta Esc.

În aceeași fereastră, la **Categoriile tale**, ștergi o categorie proprie apăsând pe × de lângă ea. Activitățile din ea rămân fără categorie. Categoriile predefinite nu se pot șterge.

![Fereastra Categorie nouă](capturi/web/06-categorie-noua.png)

## Activitățile critice și notificările

Pentru o activitate importantă, pornește **Critic** în formular înainte să apeși **Adaugă**. Activitatea primește eticheta **Critic**. Cu o oră înainte de termen, browserul afișează notificarea „KubiDoIt: titlul activității”, împreună cu termenul. Un clic pe notificare te duce în aplicație.

- Prima dată când pornești **Critic**, browserul te întreabă dacă permiți notificările. Alege **Permite**.
- Dacă până la termen a rămas mai puțin de o oră, notificarea apare imediat după ce adaugi activitatea.
- Notificarea apare doar dacă aplicația e deschisă într-un tab. Tab-ul poate fi în fundal, iar fereastra poate fi minimizată.
- O activitate ștearsă sau marcată **Complet** ori **Anulat** nu mai trimite notificarea. Dacă o reactivezi, reminderul revine.
- Dacă notificările sunt blocate, sub **Critic** apare o explicație. Le poți permite din iconița de lângă adresa site-ului, la **Notificări**. După aceea reîncarcă pagina.
- Notificările funcționează în browserele de pe calculator. În browserele de pe telefon de obicei nu apar.

![Notificarea pentru o activitate critică](capturi/web/07-notificare.png)

## Statisticile

Pe pagina **Statistici** alegi perioada din partea de sus: **Azi** sau **Săptămâna aceasta**. Săptămâna începe luni și se termină duminică, după ora României.

- **Finalizate azi** sau **Finalizate săptămâna aceasta** arată câte activități ai marcat **Complet** în perioada aleasă. Sub număr e scrisă perioada.
- **Rata de finalizare** arată ce procent din activitățile cu termen în perioada aleasă sunt complete. Activitățile anulate nu intră în calcul.
- Căsuțele colorate arată câte activități cu termen în perioadă are fiecare status. Totalul e scris sub ele.

Cifrele se actualizează imediat ce schimbi statusul unei activități.

![Pagina Statistici](capturi/web/08-statistici.png)

## Pe telefon

Aplicația se folosește la fel în browserul telefonului, la aceeași adresă. Paginile se adaptează ecranului, iar meniul se deschide din butonul ☰ din dreapta sus.

<img src="capturi/web/09-telefon.png" alt="Pagina Activități pe telefon, cu meniul deschis" width="320">

## Probleme frecvente

**Apare mesajul „Nu am putut încărca activitățile.”** Verifică conexiunea la internet și apasă **Reîncearcă**. Dacă o activitate sau o categorie nu s-a salvat, ce ai scris rămâne în formular și poți încerca din nou. Mesajul de eroare se închide cu **Închide**.

**Nu primesc notificări.** Verifică pe rând:

- Activitatea are eticheta **Critic**, nu e completă sau anulată, iar termenul nu a trecut.
- Notificările sunt permise pentru site, din iconița de lângă adresă.
- Tab-ul cu aplicația e deschis.
- Notificările sunt pornite în Windows, din Setări, Sistem, Notificări, iar modul „Nu deranja” e oprit.
- Folosești un browser de pe calculator.
