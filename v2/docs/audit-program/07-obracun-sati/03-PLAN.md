# M07 — Plan verifikacije sedmičnog obračuna preko mjeseca

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), specifikacija 07 §1.1–1.2, §1.8.

**Status:** statički pregled je urađen; izvršna provjera i vlasnička odluka nisu. Kodiranje ostaje iza **`KREĆEMO U KODIRANJE: 7`**.

| Faza | Aktivnost | Dokaz/izlaz | Kapija |
|---|---|---|---|
| P0 — pravilo | Vlasnik bira WEEKLY ponašanje kad sedmica presijeca mjesečni period; definiše status prethodnih dana, conflict/blocker, zaključani prethodni period i datum pripisivanja | Zapisana odluka u `ODLUKE.md`, primjeri sa očekivanim satima/iznosima | Bez odluke nema promjene obračuna |
| P1 — statički dokaz | Završeno: granice perioda, mjesečni upit, `priorWeekMinutes`, sedmični drugi prolaz, domain i integration testni ankeri mapirani | 01-AUDIT i dokazna matrica | DB/runtime ponašanje nije provjereno |
| P2 — test prije popravke | Dodati integration test za sedmicu koja počinje prethodnog mjeseca; najmanje 36 h prije granice i 8 h u periodu uz prag 40 h; dodati slučaj bez prethodnih sati | Test koji zadaje dane i poredi mjesečne kategorije/iznose sa odlukom | Ne označavati COVERED dok testni blok ne postoji |
| P3 — rubni statusi | Testirati `weekStartIso` koji nije ponedjeljak, nepotvrđeni/konfliktni raniji dan i prethodni APPROVED/LOCKED period | Očekivani blocker ili dozvoljeni kontekst, bez retroaktivnog prepisivanja | Politika iz P0 mora odgovoriti na svako stanje |
| P4 — implementacija nakon kapije | Po vlasničkoj frazi, provesti sedmični kontekst bez emitovanja tuđih mjeseci u tekućem payroll runu | Diff i transakcijski trag; odluka i datumi očuvani | Bez izmjene M6 WORKDAY vidljivosti u istom paketu |
| P5 — regresija | Pokrenuti domain i payroll integration testove, M6 `WORKDAY` idempotenciju, relevantni lint/typecheck/build | Komande, commit SHA, CI/log rezultat | Samo stvarno pokrenut rezultat je dokaz |
| P6 — pilot | Računovođa potvrđuje jedan obračun na stvarnoj podjeli mjeseca, poredi raspis i iznos sa nezavisnim obračunom | Potpisan pilot zapis i vlasnička potvrda | Nakon testova; bez deploy tvrdnje unaprijed |

## Trenutni dokazni zapis

Pregledane su `payroll-period-service.ts:449-452,782-857`, `payroll-hours.ts:124-156`, `payroll-period.integration.test.ts:234-255` i `payroll-hours.test.ts:199-214`. Testovi, DB probe, lint/build, deploy i pilot nisu pokrenuti. Nisu planirane DB migracije; to potvrditi ako vlasnička odluka traži promjenu podataka.
