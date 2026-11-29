# M05 — Kvarovi: plan nakon trijaže

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 05](../../specs/05-mehanizacija.md).

**Status:** plan audit nalaza; nijedan paket nije započet u poslovnom kodu. M05-F001/F002 su statički S0 kandidati; testovi, DB provjere i popravka nisu izvršeni.

## 1. Kapije

1. Vlasnik potvrđuje otvorena pitanja u `STATE.md`: ponašanje ispod praga, jednakost praga i da li `revise` smije postaviti `APPROVED` ispod praga.
2. Zatvoriti M5→M9 granicu za `origin: FAULT`; potvrditi ownership oznaku M8/M9 iz `00-VEZE.md` i zadržati M9 API/DB provjeru u prvom paketu.
3. Prije nove migracije pregledati RLS/FORCE RLS, grants, trigger redoslijed, rollback i testni DB principal; cross-table pravilo ne rješavati samo `CHECK`-om.
4. Bez `KREĆEMO U KODIRANJE: 5` nema izmjene business code, migracije, UI-ja niti testova.
5. Ranije tačke 1–7 o istoj klasi greške na susjednim rutama ostaju kriteriji; prije Etape B prenijeti njihove postojeće formulacije u izvršnu checklistu, bez prepravljanja ili zatvaranja.

## 2. Paketi rada

### Etapa A — odluke i testni ugovor

Prije koda vlasnik zatvara pitanja iznad. Zatim mapirati svaki upisni put koji može postaviti kvar na `APPROVED` ili vezati servisni nalog, uključujući API, sync, DB trigger i M9. Nijedan rezultat iz static audit testa ne tumačiti kao runtime dokaz.

### Etapa B — P1, prvi paket: „zatvori S0 kvara“ (M05-F001/F002)

**Obavezno:** P1 mora biti prvi paket u Etapi B. Prvo dodati regresione testove i pokrenuti ih na neizmijenjenom kodu da se pokaže postojeći kvar; tek nakon zabilježenog neuspjeha popraviti putanje. Ovo je plan za autorizovanu implementaciju, ne test koji je izvršen u auditu.

**Površine:** `machine-fault-revise.ts`, `machine-fault-decide.ts`, `machine_fault_open_service_order()` i njeni DB guardi, M9 `service-order-service.ts`/`POST /api/service-orders`, relevantni permissions i postojeći `/ured/kvarovi`/`FaultActions`.

**Ishod:**
- `PROJECT_MANAGER` i `MECHANIC` ne mogu direktno prebaciti kvar iznad praga u `APPROVED`; API vraća `FORBIDDEN` sa kodom `NEEDS_APPROVAL`.
- `OWNER`/`ADMIN` prolaze samo kroz `machines.fault.approve`, uz odobren `approval_requests` zapis i atomski prelaz kvara.
- DB trigger/guard odbija `APPROVED` za iznos iznad praga bez odgovarajućeg odobrenog zahtjeva; provjera pokriva `INSERT` i `UPDATE`, ne samo ovu rutu.
- M9 `origin: FAULT` traži `faultId` i odobren kvar; nalog vezan na `OPEN`/`WAITING_APPROVAL` se odbija. Drugi origin ne može neprimjetno vezati kvar.
- Jedno odobrenje otvara tačno jedan nalog; odbijeni pokušaji ne mijenjaju status, zahtjev, revision ni broj naloga.

**Testna kapija prije popravke:** API regresija za PM i mehaničara sa `status: APPROVED`; test da odobrenje ostaje `OPEN`, kvar `WAITING_APPROVAL`, nalog ne postoji i odgovor nosi `NEEDS_APPROVAL`. M9 API pokušaj naloga za `OPEN` kvar mora pasti. Potvrditi da ovi testovi padaju prije promjene.

**Testna kapija poslije popravke:** OWNER/ADMIN approve daje `approval_requests.status='APPROVED'`, kvar `APPROVED` i jedan servisni nalog; DB direct INSERT/UPDATE kvara iznad praga bez zahtjeva se odbija; retry/dupli approve ne pravi drugi nalog; scope, druga firma i neprijavljen zahtjev su odbijeni. Provjeriti rollback i transakcijsku dosljednost.

### P2 — Spec i ponašanje ispod praga (M05-F003)

**Blokada:** počinje tek nakon vlasničkog odgovora. `createMachineFault` i sync trenutno daju `OPEN`, test očekuje `OPEN`, a spec kaže odmah `APPROVED`. Uskladiti create/sync/status/order ponašanje samo prema potvrđenoj namjeri; ne zaključivati da `revise` smije ili ne smije odobriti jeftin kvar.

**Testna kapija:** iznos ispod praga kroz API create i sync; tačno jednak prag; stanje zahtjeva; pravo uloge; revizija bez side-effecta; očekivani servisni nalog ili njegovo odsustvo. Posebno zadržati kritični `FAIL` dnevnog pregleda bez procjene troška kao zaseban slučaj.

### P3 — Verifikacija i trag

Nakon P1/P2: ciljano pokrenuti integracione testove M5 i M9, DB migracije/preflight, grant/RLS provjere, lint, typecheck i build. Zabilježiti tačne komande i ishode. Test-file prisustvo, statički pregled i lokalni test ne dokazuju produkcijski deploy ili pilot.

## 3. Zavisi od i rizici

- M1 session/tenant kontekst i M2 scope helpers ostaju autoritativni; M5 ne mijenja njihove politike.
- M9 je vlasnik servisnih naloga; korekcija API-ja/DB ograničenja traži koordinaciju i poseban M9 test, bez širenja ovog izvještaja na cijeli M9.
- DB `CHECK` ne može provjeriti red u `approval_requests`; potreban je DB trigger/guard ili ekvivalentna DB granica uz API provjeru.
- Trigger se aktivira i na `INSERT` i na statusni `UPDATE`; direktni DML mora biti obuhvaćen, a ne samo servisni sloj.
- M9 postojeći test za servisni nalog iz `OPEN` kvara očekuje `200`; prije izmjene vlasnik treba prihvatiti promjenu tog ugovora.
- Granica tačno na pragu nije precizirana; trenutno `initialFaultStatus()` koristi `>=`.
- Bez novih vizuelnih obrazaca; postojeći `FaultActions` i alert se mogu zadržati. Svaka nova površina traži `UI-ODOBRENJE`.

## 4. ODLOŽENO

- Vlasničke odluke o `revise`/automatskom odobrenju ispod praga, jednakosti praga i M8/M9 numeraciji.
- Ranije tačke 1–7 o istoj klasi greške na susjednim rutama ostaju otvorene i obavezne; njihov tačan tekst mora biti sačuvan prije Etape B.
- M6 PM opseg/vidljivost iznosa i M7 sedmični obračun preko granice mjeseca su izvan M5 plana i ostaju nerazjašnjeni.

**Trenutna faza:** statički audit; nijedan paket nije implementiran niti izvršen.
