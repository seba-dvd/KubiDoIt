# Ghid de utilizare pentru aplicația mobilă

KubiDoIt pe telefon: activitățile tale, pe categorii, cu reminder înainte de termen chiar dacă aplicația e închisă, și cu grupuri în care împarți activitățile cu alții. Contul e același ca pe web (https://kubi-do-it.vercel.app), iar ce schimbi pe telefon apare și pe web, și invers.

## Cuprins

- [Instalarea](#instalarea)
- [Contul](#contul)
- [Activitățile](#activitățile)
- [Statusurile](#statusurile)
- [Categoriile](#categoriile)
- [Activitățile critice și notificările](#activitățile-critice-și-notificările)
- [Grupurile](#grupurile)
- [Statisticile](#statisticile)
- [Profilul](#profilul)
- [Sincronizarea cu web-ul](#sincronizarea-cu-web-ul)
- [Probleme frecvente](#probleme-frecvente)

## Instalarea

### Android

1. Pe telefon, deschide pagina build-ului: https://expo.dev/accounts/kubandas-team/projects/kubidoit/builds/b951a642-03aa-4326-adca-c8953cac8e83
2. Apasă **Install** (sau descarcă fișierul `.apk`) și deschide-l.
3. Dacă Android întreabă, permite instalarea aplicațiilor din această sursă (browserul sau managerul de fișiere). Este o aplicație distribuită direct, nu din Google Play.
4. Deschide **KubiDoIt** din lista de aplicații.

Aplicația are nevoie de conexiune la internet.

### iPhone

Pentru iPhone nu există un fișier de instalare: Apple permite instalarea în afara App Store doar cu un cont de dezvoltator plătit. Pe iPhone ai două variante:

- folosește aplicația web în Safari, la https://kubi-do-it.vercel.app (vezi [ghidul web](ghid-utilizare-web.md));
- pentru dezvoltatori: aplicația rulează în **Expo Go**, pornită de pe calculator cu `npm run dev:mobile` (pașii sunt în [README](../README.md#instalare-și-rulare)). Ecranele sunt aceleași ca pe Android.

În bara de jos a aplicației sunt patru taburi: **Activități**, **Grupuri**, **Statistici** și **Profil**.

## Contul

### Autentificarea

La prima deschidere apare ecranul **Autentificare**. Introdu emailul și parola, apoi apasă **Autentificare**. Rămâi conectat și după ce închizi aplicația, până apeși **Deconectare** în **Profil**.

Iconița cu ochi din câmpul de parolă arată sau ascunde parola.

<img src="capturi/mobil/01-autentificare.png" alt="Ecranul Autentificare" width="280">

### Crearea unui cont

1. Pe ecranul **Autentificare**, apasă **Înregistrare**, lângă „Nu ai cont?”.
2. Completează **Email**, **Parolă** și **Confirmă parola**. Sub parolă, lista de cerințe se bifează pe măsură ce scrii: cel puțin 8 caractere, o literă mică, o literă mare și o cifră.
3. Apasă **Creează cont**. Primești un email de confirmare: deschide linkul din el ca să-ți activezi contul, apoi autentifică-te.

Dacă emailul nu a sosit, verifică și folderul Spam, apoi apasă **Retrimite emailul**. Contul creat pe telefon merge și pe web, și invers.

<img src="capturi/mobil/02-inregistrare.png" alt="Ecranul Înregistrare, cu lista de cerințe pentru parolă" width="280">

### Am uitat parola

1. Pe ecranul **Autentificare**, apasă **Am uitat parola**.
2. Scrie emailul contului și apasă **Trimite linkul**. Mesajul de confirmare apare indiferent dacă adresa are cont sau nu.
3. Deschide pe telefon linkul din email. Aplicația se deschide direct la **Parolă nouă**.
4. Scrie parola nouă de două ori și apasă **Salvează parola**. Primești și un email care confirmă schimbarea.

## Activitățile

### Adăugarea unei activități

Apasă butonul rotund **+** din colțul de jos al tabului **Activități**. Se deschide fereastra **Activitate nouă**:

| Câmp          | Ce completezi                                                            |
| ------------- | ------------------------------------------------------------------------ |
| **Titlu**     | obligatoriu, cel mult 200 de caractere                                   |
| **Termen**    | data și ora, implicit mâine la 12:00                                     |
| **Categorie** | opțional, implicit „Fără categorie”                                      |
| **Grup**      | apare doar dacă ești într-un grup; implicit „Personală” (o vezi doar tu) |
| **Critic**    | dacă îl pornești, primești o notificare cu o oră înainte de termen       |

La **Termen**, pe Android apeși **Data** și apoi **Ora**, fiecare cu fereastra ei. Pe iPhone atingi direct data sau ora de lângă „Termen”.

Apasă **Adaugă**. Fereastra se închide și activitatea apare în listă. Dacă salvarea nu reușește, de exemplu fără internet, apare un mesaj și ce ai scris rămâne în formular.

<img src="capturi/mobil/03-activitate-noua.png" alt="Fereastra Activitate nouă" width="280">

### Lista de activități

Fiecare activitate apare pe un card cu titlul, termenul și statusul. Bordura din stânga are culoarea statusului. Activitățile critice au eticheta roșie **Critic**, iar cele de grup au eticheta cu numele grupului.

Primele în listă sunt activitățile restante, apoi cele care urmează, cele complete și cele anulate. Dintre cele cu același status, prima e cea cu termenul cel mai apropiat.

Butoanele **Toate**, **Restant**, **Urmează**, **Complet** și **Anulat** de deasupra listei arată câte activități are fiecare status. Atinge unul ca să filtrezi lista.

Trage lista în jos ca să o reîncarci (pull-to-refresh).

<img src="capturi/mobil/04-activitati.png" alt="Tabul Activități" width="280">

### Ștergerea

Butonul **Șterge** de pe card te întreabă „Ștergi activitatea?”. Confirmă cu **Șterge** sau renunță cu **Anulează**. Ștergerea nu se poate anula.

## Statusurile

| Status      | Culoare  | Când                                                         |
| ----------- | -------- | ------------------------------------------------------------ |
| **Restant** | roșu     | termenul a trecut, iar activitatea nu e completă sau anulată |
| **Urmează** | albastru | termenul nu a trecut încă                                    |
| **Complet** | verde    | ai apăsat **Complet**                                        |
| **Anulat**  | gri      | ai apăsat **Anulează**                                       |

**Urmează** devine **Restant** singur, în cel mult 30 de secunde după ce trece termenul.

**Complet** și **Anulat** le alegi cu butoanele de pe card. O activitate completă sau anulată are butonul **Reactivează**, care o readuce la **Urmează** sau **Restant**, în funcție de termen.

## Categoriile

Categoriile **Muncă**, **Școală** și **Sală** există pentru toți. Poți adăuga și categorii proprii, pe care le vezi doar tu.

### Filtrarea și gruparea

În tabul **Activități**, la **Categorii**, atinge una sau mai multe categorii: lista păstrează doar activitățile din ele. **Resetează** anulează selecția. Filtrul de status se aplică peste cel de categorii.

Comutatorul **Grupează** împarte lista în câte o secțiune pentru fiecare categorie, cu numărul de activități. „Fără categorie” e ultima.

<img src="capturi/mobil/05-categorii.png" alt="Lista filtrată pe categorii și grupată" width="280">

### Categorie nouă

1. Atinge **+ categorie nouă**, la capătul rândului de categorii.
2. Scrie numele, de cel mult 40 de caractere, și apasă **Salvează**.

Nu poți avea două categorii cu același nume; literele mari și diacriticele nu contează. În aceeași fereastră, la „Categoriile tale”, ștergi o categorie proprie cu × de lângă ea. Activitățile din ea rămân fără categorie. Categoriile predefinite nu se pot șterge.

## Activitățile critice și notificările

Pentru o activitate importantă, pornește **Critic** în fereastra **Activitate nouă**. Cu o oră înainte de termen, telefonul afișează notificarea „KubiDoIt: titlul activității”, cu termenul.

- Prima dată când pornești **Critic**, telefonul te întreabă dacă permiți notificările. Alege **Permite**.
- Notificarea apare **și cu aplicația închisă**: e programată pe telefon.
- Dacă până la termen a rămas mai puțin de o oră, notificarea apare imediat, o singură dată.
- O activitate ștearsă sau marcată **Complet** ori **Anulat** nu mai trimite notificarea. Dacă o reactivezi, reminderul revine. Schimbările făcute pe web mută și ele reminderul: imediat, dacă aplicația e deschisă, altfel la următoarea deschidere.
- Dacă notificările sunt blocate, sub **Critic** apare o explicație. Le poți permite din setările telefonului, la aplicația KubiDoIt, apoi **Notificări**.

<img src="capturi/mobil/06-notificare.png" alt="Notificarea pentru o activitate critică" width="280">

## Grupurile

Un grup e o listă comună: toți membrii văd, completează și șterg activitățile grupului. Activitățile tale personale rămân doar ale tale.

### Crearea unui grup și invitarea altora

1. Deschide tabul **Grupuri** și apasă **Grup nou**.
2. Scrie numele grupului (de exemplu „Familia”) și apasă **Creează**. Tu ești **Administrator**.
3. La **Cod de invitație** apasă **Trimite** și alege aplicația prin care trimiți codul (WhatsApp, mesaje, email).

### Intrarea într-un grup

1. În tabul **Grupuri**, apasă **Intră cu un cod** (din meniul cu numele grupului, dacă ești deja într-un grup).
2. Scrie codul de 10 caractere primit și apasă **Intră**. Literele mici și spațiile nu contează.

Dacă apare „Nu există niciun grup cu acest cod.”, verifică codul cu cel care ți l-a trimis.

### Ecranul unui grup

- **Numele grupului**, sus: atinge-l ca să alegi alt grup, să creezi unul nou sau să intri cu un cod.
- **Membri**: cine e în grup și rolul fiecăruia. Administratorul poate scoate un membru cu iconița de lângă numele lui.
- **Activități comune**: activitățile grupului, cu eticheta „autor · grup”. **Adaugă** deschide **Activitate nouă** cu grupul deja ales.
- **Părăsește grupul** (membru): nu mai vezi activitățile grupului; poți reveni cu codul.
- **Șterge grupul** (administrator): grupul dispare pentru toți. Activitățile lui rămân la cei care le-au creat, ca activități personale.

Trage ecranul în jos ca să reîncarci grupul, membrii și activitățile.

<img src="capturi/mobil/07-grupuri.png" alt="Tabul Grupuri, cu codul de invitație, membrii și activitățile comune" width="280">

## Statisticile

Tabul **Statistici** arată, pentru toate activitățile tale:

- câte activități are fiecare status, în câte o căsuță cu culoarea statusului;
- **Rata de finalizare**: ce procent din activități sunt complete. Activitățile anulate nu intră în calcul;
- totalul activităților.

Cifrele se actualizează imediat ce schimbi statusul unei activități.

<img src="capturi/mobil/08-statistici.png" alt="Tabul Statistici" width="280">

## Profilul

În tabul **Profil** vezi emailul cu care ești conectat și versiunea aplicației, de care ai nevoie când raportezi o problemă.

- **Schimbă parola** deschide **Parolă nouă**.
- **Deconectare** te scoate din cont și te duce la **Autentificare**. Reminderele programate pe telefon se anulează.

## Sincronizarea cu web-ul

Telefonul și web-ul folosesc același cont. O activitate adăugată, completată sau ștearsă pe web apare pe telefon în câteva secunde, fără reîncărcare, cât timp aplicația e deschisă și are internet. Dacă telefonul a fost offline, trage lista în jos ca să aduci modificările pierdute.

## Probleme frecvente

**Apare „Eroare la încărcare”.** Verifică conexiunea la internet și apasă **Reîncearcă**.

**Nu primesc notificări.** Verifică pe rând:

- Activitatea are eticheta **Critic**, nu e completă sau anulată, iar termenul nu a trecut.
- Notificările sunt permise pentru KubiDoIt în setările telefonului.
- Modul „Nu deranja” e oprit.
- Pe Android, economisirea bateriei nu blochează KubiDoIt (Setări → Aplicații → KubiDoIt → Baterie → fără restricții).

**Linkul din email nu deschide aplicația.** Deschide-l pe telefonul pe care e instalată aplicația. Un link de resetare se poate folosi o singură dată; dacă a expirat, cere altul cu **Am uitat parola**.

**Nu văd o activitate adăugată de pe web.** Trage lista în jos ca să o reîncarci.

**Nu pot instala APK-ul.** Permite instalarea din surse necunoscute pentru aplicația din care deschizi fișierul (browserul sau managerul de fișiere), apoi încearcă din nou.
