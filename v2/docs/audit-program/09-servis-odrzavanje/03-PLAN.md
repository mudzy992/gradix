# M09 — Plan verifikacije i popravke

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 09](../../specs/09-servis-odrzavanje.md) §§1–5.

**Status:** statički pregled završen. Testovi, build, DB/RLS proba, deploy i pilot nisu pokrenuti. Poslovni kod ostaje nepromijenjen do vlasnikove fraze **`KREĆEMO U KODIRANJE: 9`**.

## Etapa A — razjašnjenje ugovora i testni nacrt

| Paket | Aktivnost | Izlaz/gate |
|---|---|---|
| A0 — permission odluka | Vlasnik potvrđuje dodatne role za `service.view/manage`, `stock.view/manage` i `equipment.view` rute. | Bez potvrde ne mijenjati dozvole; pitanje ostaje u `STATE.md`. |
| A1 — cancel ugovor | Razriješiti razliku: §1.1 dopušta `CANCELLED` iz svakog stanja osim `DONE`, dok §3 navodi reject bez posebne cancel rute. | Bez tumačenja ne dodavati novi API ni UI. |
| A2 — testna osnova | Napisati regresije za F001–F003 i zabilježiti rezultat na neizmijenjenoj grani. | Nijedna popravka S0 ne počinje prije testa koji pokaže postojeće ponašanje i željeni invariant. |

## Etapa B — popravke (redoslijed)

| Paket | Aktivnost | Dokaz/izlaz | Kapija/rizik |
|---|---|---|---|
| P1 — zatvori novčane S0 | Prvo dodati i pokrenuti API+DB regresije: stvarni total 0 uz pozitivan stari predračun knjiži 0; neparsabilan/negativan POST predračun se odbije bez reda/zahtjeva; PATCH dok je zahtjev OPEN ne može odobriti drugi iznos niti otključati `start`. Tek nakon crvenog baseline-a mijenjati servis i transakciju. | `f8-service-orders.integration.test.ts`: tri nova slučaja, assertion na HTTP rezultat, `service_orders`, `approval_requests` i `cost_entries`. | M09-F001–F003, S0 privremena; provjeriti nulu naspram nepoznatog i retry/rollback prije promjene. |
| P2 — usaglasi role i scope | Nakon A0 testirati svaku rolu na GET/list/detail, POST/PATCH/start/finish/parts, stock read/write i approval; provjeriti PROJECTS scope, drugu firmu i anoniman zahtjev. Uskladiti route, servis i UI s potvrđenim ugovorom. | Role matrix API+DB; HTTP odgovor bez troška/zalihe za zabranjenu rolu i bez cross-tenant metapodataka. | M09-F004; ACCOUNTANT vidi finansijske iznose, PM/SS trenutno dobijaju dodatni write. |
| P3 — preventivni ciklus | Dodati HOURS/KM/DAYS testove za plan ekran i worker; odabrati mjerilo iste jedinice, pozvati pomak plana na završetku i povezati mjesečne actuals sa `SERVICE` komponentom. | M9 integration testovi: due status, jedna obavijest/nalog po ciklusu, završetak pomjera plan, actuals upsert/storno i historijski snapshot ostaje. | M09-F005–F007; koordinisati M5 mjerni izvor; ne preuzimati M11 skladišni scope. |
| P4 — lokalni datum i Pregled | Ujednačiti datum pouzdanosti, satnice, `occurred_on` i M9 agregata sa `companies.timezone`; odobrenje pažnje broji stvarni OPEN request; linkovi kartice otvaraju traženi status. | Rubni testovi oko ponoći za dvije zone; test overdue plana, `PLANNED` bez approvala i statusnog linka. | M09-F008/F009; worker i zajednički Pregled se potvrđuju u M12, bez pretpostavke da je posao isporučen. |
| P5 — među-modulska verifikacija | Provjeriti APPROVED fault → jedan nalog; M6 dobija tačno jedan projektni ili mašinski trošak; servisni OUT je idempotentan i M11 može proširiti skladišni model bez paralelnog stanja. | Ciljani M9 API+DB testovi uz M5/M6/M11 ugovorne assertione. | Ne duplirati M05-F002; M6 ledger i M11 nabavka ostaju vlasnicima tih modula. |
| P6 — runtime kapija | Nakon odobrenja i popravki pokrenuti ciljane M9 integration/domain/UI testove, migration/RLS preflight, staged audit lint, typecheck i build; zatim planirati pilot sa OWNER/ADMIN/MECHANIC i potvrđenim rolama. | Sačuvati komande, stvarni izlaz, DB ref i pilot nalaze; tek tada mijenjati status matrice u COVERED ili zatvoriti nalaz. | Ne zaključivati iz postojanja testa; deploy/pilot tek nakon prolaza i vlasnikove saglasnosti. |

## ODLOŽENO

- M05-F002 ostaje jedini nalaz za prijem OPEN fault-a; M9 testira odobreni fault handoff, ne ponavlja M5 audit.
- Pisanje u `machines.meter_value` naspram `machine_meter_readings` je M5 handoff; M9 ovdje bilježi zavisnost i testni ugovor, ne mijenja M5 kod.
- M6 ledger/storno/scope, M11 skladište/nabavka i M12 dostava/rangiranje Pregleda ne ulaze u M9 popravku.
- `serviceAttention` vraća `null` izvan COMPANY scope-a; specifikacija ne definiše opseg kartice. Razriješiti prema M09 zahtjevu i assignment-filterisanom `preventive_due`; do tada nije nalaz.
- Spec 09 §§1.3/5 dodjeljuje proširenje skladišta M10, a INVENTAR M11 (M10 je dnevnik/HSE). Potvrditi vlasništvo i uskladiti referencu; bez M9 kodne izmjene.
- U završnom `00-UKRSTENO.md` dodati **„zajednički obrasci“** za M05-F001, M09-F001–F003 i M08 handoff cijena/odobrenja; ne kopirati nalaze među modulima.
- Nova vrsta komponente, approval inbox ili dijalog nosi `UI-ODOBRENJE`; postojeći ekrani su dovoljni za testnu specifikaciju.
