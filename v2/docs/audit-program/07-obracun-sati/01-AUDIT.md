# M07 — Obračun sati: sedmični prag na granici mjeseca

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**Normativno:** [specifikacija 07](../../specs/07-obracun-sati-trosak-rada.md) §1.1–1.2 i §1.8; `ODLUKE.md` D-039 za M3/M6 granicu. Pregled je fokusiran na WEEKLY obračun preko mjesečnog perioda i povezane pristupne granice; nije potpuna revizija svih M7 tokova.

## Opseg i dokazni standard

Statički su pregledani `periodBounds()`, `loadPeriodDays()`, sedmični drugi prolaz u `payroll-period-service.ts`, domenski `classifyDay()`, relevantni testovi, dozvole za payroll i M6 `WORKDAY` granica. Testovi, lint/build, DB probe, deploy i pilot nisu pokrenuti. Testni blokovi su samo ankeri, ne dokaz prolaza.

## Planirano naspram postojećeg

- Spec 07 definiše obračun po kalendarskom mjesecu i WEEKLY ili DAILY prag; ne definiše kako se sedmični akumulator prenosi preko prvog/posljednjeg dana mjeseca.
- `periodBounds()` vraća prvi i zadnji datum mjeseca. `loadPeriodDays()` učitava samo dane unutar tih granica, sa potvrđenim statusom; upit ne učitava prethodne dane iste sedmice.
- Prvi prolaz poziva `classifyDay()` sa `priorWeekMinutes: 0`. WEEKLY drugi prolaz grupiše samo učitane dane i kreće sa `accumulated = 0` na početku svake sedmice. Zato prva djelimična sedmica mjeseca ne dobija sate iz prethodnog mjeseca.
- Komentar servisa kaže da sedmični prag uključuje dane van mjeseca (primjer 30.01–05.02), ali query opsega i drugi prolaz ih ne učitavaju. Domena podržava `priorWeekMinutes`; problem je što mjesečni servis ne dobavlja prethodni kontekst.
- Integracioni test WEEKLY obračuna koristi 02–06.03, bez prelaska granice mjeseca. Domenski test ručno zadaje 36 prethodnih sati, ali ne testira mjesečni servis niti izvor tog konteksta.
- M7 dozvole razdvajaju `payroll.view/manage/approve` od `payroll.hours.export`; `getMyPayroll()` veže vlastite podatke preko `workers.user_id`, a iznosne linije vraća tek za APPROVED/LOCKED. Postojeći test pokriva taj servisni slučaj, ali nije pokrenut.
- M7 knjiži trošak rada `WORKDAY` u M6 ledger. Spec 07 §1.8.29 kaže PM/šef vide sate, nikad iznose; M6 D-041 ostavlja PM `COMPANY` scope i M6 vidljivost WORKDAY iznosa otvorenim. Ovaj M7 pregled ne odlučuje M6 pristup.

## Privremeni nalaz

M07-F001 | S1 privremena | Uz WEEKLY osnov, prva djelimična sedmica mjeseca resetuje akumulator i izostavlja sate iz prethodnog mjeseca; prekovremeni sati/iznos na početku perioda mogu biti pogrešno klasifikovani. | Dokaz: `payroll-period-service.ts:782-786,831-857`; `payroll-hours.ts:148-156`. | Prijedlog: vlasnik definiše prenos sedmičnog konteksta; dodati mjesečni integracioni test prije izmjene.

## Kontrole i otvorena pitanja

- Nalaz je uslovan: WEEKLY osnova i potvrđeni rad u istoj sedmici prije početka mjesečnog perioda. Puni sedmični test unutar jednog mjeseca pokriva osnovni akumulator, ne ovu granicu.
- Vlasnik treba odrediti da li se sati prethodnog mjeseca koriste samo kao sedmični kontekst za dane tekućeg perioda, da li se prag resetuje na mjesec ili vrijedi treće pravilo. Ne birati jednu mogućnost iz koda.
- Ako se prenosi prethodni kontekst, odlučiti kako postupiti kada dan ranijeg mjeseca nije potvrđen, ima otvoren sukob ili je raniji period već APPROVED/LOCKED; i da li to blokira tekući obračun.
- Razjasniti pripisivanje prekovremenog troška po datumu rada i međudjelovanje sa M6 `cost_entries`; ne mijenjati M6 iznose ili payroll ugovor u ovom auditu.
- Nema testa za kalendarsku sedmicu koja presijeca obračunski mjesec. Testovi navedeni u matrici nisu izvršeni.

Nije mijenjan poslovni kod, specifikacija, migracija, test ili UI. Implementacija ostaje iza **`KREĆEMO U KODIRANJE: 7`**.
