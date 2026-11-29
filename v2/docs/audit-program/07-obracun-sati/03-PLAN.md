# M07 — Plan verifikacije sedmičnog obračuna i izvoza

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), specifikacija 07 §1.1–1.2, §1.6, §1.8 i `ODLUKE.md` D-042.

**Status:** statički pregled je urađen; izvršna provjera i pravilo sedmične granice nisu. Kodiranje ostaje iza **`KREĆEMO U KODIRANJE: 7`**.

| Faza | Aktivnost | Dokaz/izlaz | Kapija |
|---|---|---|---|
| P0 — WEEKLY pravilo | Vlasnik bira ponašanje kad sedmica presijeca mjesec; definiše status ranijih dana, conflict/blocker, raniji APPROVED/LOCKED period i datum pripisivanja | Odluka u `ODLUKE.md`; primjeri sa očekivanim satima/iznosima | Bez odluke nema promjene obračuna |
| P1 — export pristup | Po D-042 odvojiti `payroll.full.export` (OWNER/ADMIN/ACCOUNTANT) od `payroll.hours.export` (PROJECT_MANAGER/SITE_SUPERVISOR). Puni `/api/pay-periods/:id/export` ne smije koristiti hours-only grants; `/api/workdays/hours-export` ne smije tražiti širi `export.data` grant koji blokira SITE_SUPERVISOR | Test svih devet kodnih rola, druga firma i anon; zasebni očekivani statusi po endpointu | D-042 je granica; bez promjene UI-a ili širenja pristupa |
| P2 — hours-only sadržaj | PM/SITE_SUPERVISOR izvoze samo radnika, datum, sate, projekat i status; bez rate, amount, totals, earnings/deduction kolona ili novca izvedivog iz export payload-a | Dekodiran CSV: tačan header, filename i redovi; asercije da nema money kolona/vrijednosti | Nema „samo UI sakrivanja“; provjera odgovora API-ja |
| P3 — puni izvoz | OWNER/ADMIN/ACCOUNTANT zadržavaju LOCKED default i eksplicitni provizorni izbor; provjeriti `OBRAČUN`, `RASPIS`, direct satnicu/iznose, `OBRACUN-2`, stanje i `obracun-YYYY-MM[-provizorno].xlsx|csv` | CSV/XLSX testovi po formatu i ulozi, bez role-specific curenja | Full grant, `payroll.view` i `payroll.approve` ostaju razdvojene sposobnosti |
| P4 — statički dokaz | Završeno: mjesečni upit, `priorWeekMinutes`, drugi prolaz, API/permission gateovi i export builder mapirani | 01-AUDIT i M07 matrica | Statički pregled nije runtime dokaz |
| P5 — WEEKLY test prije popravke | Dodati integration test za 36 h prije granice i 8 h u periodu uz prag 40 h, te slučaj bez prethodnih sati | Test koji poredi mjesečne kategorije/iznose sa P0 odlukom | Ne označavati COVERED dok testni blok ne postoji |
| P6 — rubni statusi i izolacija | Testirati firmni `weekStartIso`, nepotvrđene/konfliktne ranije dane, raniji APPROVED/LOCKED period, drugi tenant i anon izvoze | Očekivani blocker ili dozvoljeni kontekst; bez retroaktivnog prepisivanja | P0 politika mora odgovoriti na svako stanje |
| P7 — implementacija i regresija | Nakon vlasničke fraze provesti P0 i P1–P3; pokrenuti domain/integration, export i M6 `WORKDAY` idempotency testove te lint/typecheck/build | Diff, komande, commit SHA i CI/log rezultat | Ne tvrditi rezultat koji nije pokrenut; ne mijenjati M6 iznosni scope |
| P8 — pilot | Računovođa potvrđuje podjelu mjeseca i pune/sate-only izvoze s nezavisnim uzorkom | Potpisan pilot zapis i vlasnička potvrda | Nakon testova; bez deploy tvrdnje unaprijed |

## Trenutni dokazni zapis

Pregledane su `payroll-period-service.ts:449-452,782-857`, `payroll-hours.ts:124-156`, `payroll-export.ts:131-198,207-247`, oba export route-a i `payroll-period.integration.test.ts:234-255,723-766`. Testovi, DB probe, lint/build, deploy i pilot nisu pokrenuti. Nisu planirane DB migracije; ponovno procijeniti ako implementacija P1/P0 traži izmjenu podataka ili grants.

## ODLOŽENO

- M07-F001 (S1): sedmična granica ostaje otvorena dok vlasnik ne izabere P0 model i statusna pravila.
- M07-F002 (S2): D-042 daje ciljnu granicu; permission split i dekodirani per-role export testovi čekaju kodnu kapiju.
