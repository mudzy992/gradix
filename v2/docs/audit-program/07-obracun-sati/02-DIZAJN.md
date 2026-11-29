# M07 — Dizajn provjere sedmičnog praga preko mjeseca

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 07](../../specs/07-obracun-sati-trosak-rada.md) §1.1–1.2, §1.8, [INVENTAR](../INVENTAR.md) §07.

**Status:** ciljni dizajn za vlasničku trijažu; nije odobrenje kodiranja. Fokus je obračunski kontekst WEEKLY sedmice koja počinje prije granice mjeseca.

## 1. Cilj i neodlučeno pravilo

Mjesečni obračun mora slijediti vlasnički potvrđenu semantiku sedmičnog praga kada prvi dan mjeseca pada usred radne sedmice. Spec 07 definiše mjesečni period i WEEKLY osnovu, ali ne kaže da li se sedmični akumulator prenosi preko obračunskog mjeseca.

Ne birati reset na mjesec niti prenos prethodnih sati bez vlasničke odluke. Ako se prenosi kontekst, odlučiti i koje statuse prethodnih dana prihvatiti, šta raditi s konfliktom/nepotvrđenim danom i da li tekući period čeka njegovu potvrdu. Mjesečna linija, izvoz i `WORKDAY` knjiženje moraju ostati pripisani odobrenom datumu rada prema usvojenom pravilu.

## 2. Mogući modeli za odluku

| Model | Ponašanje | Posljedica koju vlasnik mora prihvatiti |
|---|---|---|
| Kontinuitet kalendarske sedmice | Raniji dani iste sedmice ulaze samo u akumulator; tekući obračun emituje svoje datume | Potrebna su pravila za potvrdu, konflikt, raniji APPROVED/LOCKED period i korekcije |
| Reset na početku mjeseca | `priorWeekMinutes` počinje od nule na prvom datumu perioda | Sedmični prag efektivno se prekida granicom mjeseca; odstupa od kontinuiteta stvarne sedmice |
| Drugi model | Vlasnik definiše drugačiju alokaciju/pripisivanje | Potrebni su primjeri i očekivani iznosi prije izmjene koda |

Nijedan model nije izabran ovim dokumentom. Trenutni komentar servisa sugeriše kontinuitet van mjeseca, ali komentar nije vlasnička odluka ni implementacija.

## 3. Ciljani tok nakon odluke

1. Učitajte periodne dane i segmente, zadržavajući mjesečne granice za payroll linije i raspis.
2. Ako odluka traži sedmični kontekst, zasebno pribavite potrebne dane iz iste sedmice prije početka mjeseca; ne dodavati ih kao nove linije tekućem periodu.
3. Primijenite status/conflict politiku i granice firme na svaki kontekstni dan; ne izvoditi sate iz SUBMITTED, nepoznatih ili neaktivnih zapisa.
4. Izračunajte `priorWeekMinutes` redom po stvarnom `weekStartIso`, radniku i datumu. Provjerite da se praznik/nedjelja/noćni prioriteti i ukupni sati ne računaju dvaput.
5. Provjerite rezultat po datumu i kategoriji, iznos satnice na dan rada, payroll raspis i idempotentni M6 `WORKDAY` ledger.
6. Tek kad testovi i vlasnik potvrde pravilo, mijenjati servis i očekivane mjesečne izlaze.

## 4. Uloge, pristup i postojeće površine

- D-042: `payroll.view/manage/approve` i puni izvoz (`payroll.full.export`, nova dozvola) samo OWNER/ADMIN/ACCOUNTANT. `payroll.hours.export` je samo PROJECT_MANAGER/SITE_SUPERVISOR i vraća sate bez satnica/iznosa. To je ciljna lista, ne opis trenutnih grants.
- Trenutno `payroll.hours.export` uključuje OWNER/ADMIN/PROJECT_MANAGER/ACCOUNTANT, a puni `/api/pay-periods/:id/export` koristi istu dozvolu; PM zatim odbija servisni `payroll.view` gate. `/api/workdays/hours-export` koristi i `export.data`, pa SITE_SUPERVISOR trenutno ne prolazi drugi gate.
- Puni izvoz ostaje na postojećoj ruti, sa `OBRAČUN`/`RASPIS`, direct amount/rate kolonama, `OBRACUN-2` zaglavljem i `obracun-YYYY-MM[-provizorno].xlsx|csv` imenom; njegova dozvola mora se odvojiti od hours-only rute.
- Sati-only ruta zadržava dozvoljene filtere i isporučuje samo `radnik,datum,sati,projekat,status`; bez satnice, iznosa, agregata zarade ili kolone kojom se novac može rekonstruisati iz izvoza.
- `/ured/obracun-sati`, `/ured/obracun-sati/[period]`, `/api/pay-periods/:id/calculate` i postojeći obračunski drill-down su postojeće površine; ne uvoditi novi ekran.
- `payroll.own.view` važi za sve role, ali `getMyPayroll()` veže nalog na samo vlastiti worker red; iznosne linije se prikazuju tek na APPROVED/LOCKED prema spec §1.8/28. Ovo nije puni izvoz i ne prima tuđi worker ID.
- M7 proizvodi `WORKDAY` trošak za M6 ledger; PM pristup iznosu u M6 ostaje prema D-041 otvoren i izvan ovog dizajna.
- D-039 navodi M3/M6 vlasničku granicu oko plaćenih pauza; taj nesklad se ne rješava ovim WEEKLY auditom.

## 5. Obavezni primjeri prije odobrenja

- Prva sedmica mjeseca ima 36 potvrđenih sati prije mjeseca i 8 sati na prvom danu u periodu, prag 40: odobreni model mora odrediti raspodjelu ta 8 sata.
- Isti period bez ranijih sati: prva smjena ne smije naslijediti tuđi akumulator.
- Početak sedmice nije ponedjeljak: test koristiti firmni `week_start`/`weekStartIso`.
- Raniji dani su neodobreni, konfliktni ili pripadaju zaključanom mjesecu: očekivani blocker/kontext potvrditi vlasnik.
- U svim slučajevima zbir kategorija, payroll iznos, izvoz i M6 `WORKDAY` trošak moraju pratiti iste datume; ne duplirati trošak pri ponovnom izračunu.

Ne uvoditi novu komponentu ili vizuelni obrazac bez `UI-ODOBRENJE`. Implementacija ostaje iza **`KREĆEMO U KODIRANJE: 7`**.
