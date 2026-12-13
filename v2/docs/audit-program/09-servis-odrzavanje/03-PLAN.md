# M09 — Plan verifikacije i popravke

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 09](../../specs/09-servis-odrzavanje.md) §§1–5.

**Status:** D-047 odobrava samo P1 (M09-F001–F003) i P5. Etapa A je mapirana; kod nije mijenjan. Prvi kodni korak su crvene regresije, prije bilo kakve popravke. P2/P3/P4/P6 nisu odobreni.

## Etapa A — odluke, mapa i testni nacrt

| Paket | Aktivnost/odluka | Izlaz/gate |
|---|---|---|
| A0 — dozvole | Dozvole za service/stock/equipment rute se NE mijenjaju u ovoj fazi. | Bez izmjena `permissions.ts` i ruta. |
| A1 — otkazivanje | Nema nove cancel rute ni UI-ja u ovoj fazi. | Postojeći reject nije proširivan. |
| A2 — testna osnova | Mapa nalaza, rola, ruta, testnih ankera i izvršnog puta je završena; bez testnog izvršenja. | Prvo dodati i pokrenuti crvene regresije za F001–F003. |

### Mapa nalaz → ruta/servis/rola

- F001: MECHANIC/`service.manage` završava nalog preko `POST /api/service-orders/[id]/finish`; tok je `service-order-actions.ts` → `service-order-transaction.ts` → `cost-entry-service.ts` (M6 ledger).
- F002: MECHANIC/`service.manage` šalje `POST /api/service-orders`; ruta poziva `createServiceOrder` u `service-order-service.ts`. Nevažeći i negativni predračun moraju se odbiti prije INSERT/approval.
- F003: MECHANIC/`service.manage` mijenja procjenu kroz `PATCH /api/service-orders/[id]` (`service-order-patch.ts`) i pokušava start; OWNER/ADMIN/`service.approve` odlučuje preko `approveServiceOrder` u `service-order-actions.ts`.
- P5 fault handoff: OWNER/ADMIN tok M05 odobrava kvar; trigger otvara nalog. MECHANIC završava servis, jedan `SERVICE_ORDER` zapis ide na projekat ILI mašinu, a servisni dio pravi OUT kretnju.
- A0 ostavlja postojeće role i route guardove netaknute; kodne popravke ostaju u M09/web, bez M6/M11/M12/M7 koda.

### Postojeći ankeri (postoje, ali nisu izvršeni)

- `f8-service-orders.integration.test.ts`: postojeći prag/approval, APPROVED fault→jedan nalog, project-only i machine-only ledger, dio/zaliha; četiri nova P1 testa su dodana, još bez DB izvršenja.
- Novi testovi: `stvarni trošak 0 uz pozitivan predračun knjiži 0 u M6`; `neparsabilan POST predračun se odbija bez naloga i zahtjeva`; `negativan POST predračun se odbija bez naloga i zahtjeva`; `PATCH uz OPEN approval obnavlja iznos i stara odluka ne otključava novu procjenu`.
- Postojeći nazivi: `APPROVED kvar otvara tačno jedan nalog; drugi APPROVED ne pravi duplikat`; `predračun iznad praga traži odobrenje i blokira početak; bez role je 403`.
- M6 ankери: `trošak sa projektom ide na projekat; bez projekta SAMO na mašinu — nikad oboje`; `nalog bez projekta knjiži trošak sa project_id NULL (samo mašina)`.
- P5 OUT anker: `f8-service-sync.integration.test.ts` ima `PART sa istim actionId skida zalihu jednom; stanje je SUM kretnji`; orders test ne ponavlja isti web zahtjev.
- `service-maintenance.test.ts` i `service-order-sync.test.ts` su domenski testovi, ne DB dokaz.

### Izvršni put i E2E

- Ciljani DB test: iz `v2`, `REQUIRE_DB_TESTS=1 pnpm --filter @gradix/web test -- src/server/f8-service-orders.integration.test.ts`.
- Web runner je `apps/web/scripts/run-tests.mjs`; `REQUIRE_DB_TESTS=1` odbija nula izvršenih ili preskočene DB testove i ispisuje `[web-db-test-summary]`.
- CI DB test korak koristi `REQUIRE_DB_TESTS=1 pnpm exec turbo run test --filter='!@gradix/mobile'`; nije mijenjan workflow.
- Playwright shard postoji u `apps/web/e2e/mehanizacija-deep.spec.ts` (`@deep-mehanizacija`); M09 E2E se doda pod isti tag. Seed izmjene samo `apps/web/scripts`, idempotentno.
- DB env, `psql`, `pg_isready` i Docker nisu dostupni; cilj je pokrenut uz `REQUIRE_DB_TESTS=1`, ali 24 testa su preskočena, 0 izvršeno i izlaz je 1. P1 red ponašanje nije provjereno.
- Bazni [CI 49041431751] pao je u DB test-koraku, ali log je EOF i ne potvrđuje M09; [CI 49041431757] je samo report-flow.

## Etapa B — popravke (redoslijed)

| Paket | Aktivnost | Dokaz/izlaz | Kapija/rizik |
|---|---|---|---|
| P1 — zatvori novčane S0 | Prvo pokrenuti API+DB regresije: total 0 uz pozitivnu procjenu knjiži 0; nevažeći/negativan POST ne upisuje red/zahtjev; PATCH obnavlja OPEN approval i blokira start stare odluke. Tek nakon crvenog DB baseline-a mijenjati servis/transakciju. | `f8-service-orders.integration.test.ts`: četiri testa, HTTP i DB. | M09-F001–F003; poznata nula naspram nepoznatog i rollback. |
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
