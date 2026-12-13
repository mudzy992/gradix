# M09 — Plan verifikacije i popravke

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 09](../../specs/09-servis-odrzavanje.md) §§1–5.

**Status:** D-047 odobrava samo P1 (M09-F001–F003) i P5. P1 baseline regresije bile su crvene u `49043283969`; CI `49045154839` potvrdio je API+DB popravke, ali P5 E2E otkrio je estimate u actual costu. Migration `5918a84` je odvojila planned od actual; CI `49046560186` pao je jer F8 fixture nije seedao M05 approval za 70000 i E2E je preskočen. Fixture korekcija sada čeka novu verifikaciju. P2/P3/P4/P6 nisu odobreni; matrica ostaje otvorena.

## Etapa A — odluke, mapa i testni nacrt

| Paket | Aktivnost/odluka | Izlaz/gate |
|---|---|---|
| A0 — dozvole | Dozvole za service/stock/equipment rute se NE mijenjaju u ovoj fazi. | Bez izmjena `permissions.ts` i ruta. |
| A1 — otkazivanje | Nema nove cancel rute ni UI-ja u ovoj fazi. | Postojeći reject nije proširivan. |
| A2 — testna osnova | Mapa nalaza, rola, ruta, testnih ankera i izvršnog puta je završena. Četiri P1 regresije su pokrenute na PostgreSQL CI baseline-u i potvrdile crvene F001–F003 prije izmjena. | P1 popravke su lokalno urađene; ciljani test poslije popravke još mora proći na stvarnoj PostgreSQL bazi. |

### Mapa nalaz → ruta/servis/rola

- F001: MECHANIC/`service.manage` završava nalog preko `POST /api/service-orders/[id]/finish`; tok je `service-order-actions.ts` → `service-order-transaction.ts` → `cost-entry-service.ts` (M6 ledger).
- F002: MECHANIC/`service.manage` šalje `POST /api/service-orders`; ruta poziva `createServiceOrder` u `service-order-service.ts`. Nevažeći i negativni predračun moraju se odbiti prije INSERT/approval.
- F003: MECHANIC/`service.manage` mijenja procjenu kroz `PATCH /api/service-orders/[id]` (`service-order-patch.ts`) i pokušava start; OWNER/ADMIN/`service.approve` odlučuje preko `approveServiceOrder` u `service-order-actions.ts`.
- P5 fault handoff: OWNER/ADMIN tok M05 odobrava kvar; trigger otvara nalog. MECHANIC završava servis, jedan `SERVICE_ORDER` zapis ide na projekat ILI mašinu, a servisni dio pravi OUT kretnju.
- A0 ostavlja postojeće role i route guardove netaknute; kodne popravke ostaju u M09/web, bez M6/M11/M12/M7 koda.

### Testni ankeri i izvršni status

- `f8-service-orders.integration.test.ts`: postojeći prag/approval, APPROVED fault→jedan nalog, projektni i mašinski ledger, dio/zaliha; četiri P1 testa su crveno potvrđena u CI baseline-u prije popravki. Ciljani post-fix DB prolaz još nije izvršen.
- P1 testovi: `stvarni trošak 0 uz pozitivan predračun knjiži 0 u M6`; `neparsabilan POST predračun se odbija bez naloga i zahtjeva`; `negativan POST predračun se odbija bez naloga i zahtjeva`; `PATCH uz OPEN approval obnavlja iznos i stara odluka ne otključava novu procjenu`.
- Baseline check anotacije na `49043283969` bilježe: ledger je upisao 70000 umjesto 0; oba invalid POST-a su vratila 200 i napravila nalog; OPEN approval je ostao 70000 umjesto 80000. Nakon patcha testovi se moraju ponovo izvršiti.
- Postojeći nazivi: `APPROVED kvar otvara tačno jedan nalog; drugi APPROVED ne pravi duplikat`; `predračun iznad praga traži odobrenje i blokira početak; bez role je 403`.
- Ledger ankeri: `trošak sa projektom ide na projekat; bez projekta SAMO na mašinu — nikad oboje` sada zahtijeva `machine_id = NULL` uz project ID; `nalog bez projekta knjiži trošak sa project_id NULL (samo mašina)` provjerava machine ID.
- P5 OUT anker: `f8-service-sync.integration.test.ts` ima `PART sa istim actionId skida zalihu jednom; stanje je SUM kretnji`. Novi `@deep-mehanizacija` Playwright tok ponavlja isti `actionId`, provjerava jedan part/OUT izvor i jedan ledger red s `project_id = NULL`, `machine_id = machine.id`.
- `service-maintenance.test.ts` i `service-order-sync.test.ts` su domenski testovi, ne DB dokaz. Tagged Playwright test je nađen sa `--list`, ali nije izvršen.

### Izvršni put i E2E

- Ciljani DB test: iz `v2`, `REQUIRE_DB_TESTS=1 pnpm --filter @gradix/web test -- src/server/f8-service-orders.integration.test.ts`.
- Web runner je `apps/web/scripts/run-tests.mjs`; `REQUIRE_DB_TESTS=1` odbija nula izvršenih ili preskočene DB testove i ispisuje `[web-db-test-summary]`.
- CI DB test korak koristi `REQUIRE_DB_TESTS=1 pnpm exec turbo run test --filter='!@gradix/mobile'`; nije mijenjan workflow.
- Playwright test za M09 P5 je dodat u `apps/web/e2e/mehanizacija-deep.spec.ts` pod `@deep-mehanizacija`; postojeći demo seed daje `mehanicar@demo.test`. Workflow nije mijenjan.
- Lokalno poslije izmjena: typecheck, ciljani ESLint, audit lint i diff check su prošli. `playwright test ... --list` je našao 18 tagovanih testova (desktop+mobile), ali testovi nisu izvršeni.
- Lokalni ciljani DB runner je pokrenut sa `REQUIRE_DB_TESTS=1`: 0 passed, 0 failed, 24 skipped (0 executed), izlaz 1 jer lokalna PostgreSQL konfiguracija nedostaje. Ovo nije prolaz.
- [CI 49043283969](https://github.com/mudzy992/gradix/actions/runs/49043283969), SHA `8d0ec2a`, jeste crveni API+DB baseline prije produkcijskih izmjena; anotacije potvrđuju sve tri F001–F003 grupe.
- [CI 49045154839](https://github.com/mudzy992/gradix/actions/runs/49045154839), SHA `ffad3bb`: DB korak je prošao; P5 E2E pao je jer ledger iznos bio 712.00 umjesto 12.00. Fault trigger je kopirao estimate u actual external cost.
- Migration `5918a84` razdvaja planned estimate od actual cost. [CI 49046560186](https://github.com/mudzy992/gradix/actions/runs/49046560186) pao je na F8 testu: fixture nije imao matching approved M05 request za iznos 70000; E2E je preskočen.
- F8 fixture je dopunjen matching APPROVED approval requestom; lokalna korekcija još mora proći CI.
- [Report 49046560177](https://github.com/mudzy992/gradix/actions/runs/49046560177) prošao. Raniji [49043244047](https://github.com/mudzy992/gradix/actions/runs/49043244047) pao je na MinIO registry rate-limit; rerun je prošao.

## Etapa B — popravke (redoslijed)

| Paket | Aktivnost | Dokaz/izlaz | Kapija/rizik |
|---|---|---|---|
| P1 — zatvori novčane S0 | Red baseline je potvrđen u CI-ju prije izmjena. Lokalni patch validira planned cost prije inserta, osvježava OPEN approval i odbija stale amount; M09 završetak predaje stvarni total, uključujući nulu, M6 `postCost`-u. | `f8-service-orders.integration.test.ts`: četiri API+DB regresije; CI post-fix je još obavezan. | M09-F001–F003; poznata nula naspram nepoznatog i rollback. Bez izmjene M6 koda. |
| P2 — usaglasi role i scope | Nakon A0 testirati svaku rolu na GET/list/detail, POST/PATCH/start/finish/parts, stock read/write i approval; provjeriti PROJECTS scope, drugu firmu i anoniman zahtjev. Uskladiti route, servis i UI s potvrđenim ugovorom. | Role matrix API+DB; HTTP odgovor bez troška/zalihe za zabranjenu rolu i bez cross-tenant metapodataka. | M09-F004; ACCOUNTANT vidi finansijske iznose, PM/SS trenutno dobijaju dodatni write. |
| P3 — preventivni ciklus | Dodati HOURS/KM/DAYS testove za plan ekran i worker; odabrati mjerilo iste jedinice, pozvati pomak plana na završetku i povezati mjesečne actuals sa `SERVICE` komponentom. | M9 integration testovi: due status, jedna obavijest/nalog po ciklusu, završetak pomjera plan, actuals upsert/storno i historijski snapshot ostaje. | M09-F005–F007; koordinisati M5 mjerni izvor; ne preuzimati M11 skladišni scope. |
| P4 — lokalni datum i Pregled | Ujednačiti datum pouzdanosti, satnice, `occurred_on` i M9 agregata sa `companies.timezone`; odobrenje pažnje broji stvarni OPEN request; linkovi kartice otvaraju traženi status. | Rubni testovi oko ponoći za dvije zone; test overdue plana, `PLANNED` bez approvala i statusnog linka. | M09-F008/F009; worker i zajednički Pregled se potvrđuju u M12, bez pretpostavke da je posao isporučen. |
| P5 — među-modulska verifikacija | Fault estimate ostaje planned, ne incurred external cost; E2E veže APPROVED fault→jedan nalog, jedan M6 red sa project ILI machine nosiocem i retry PART→jedan OUT. | M09 migration i DB assertion su dodani; tagged E2E provjerava `machine_id`, `project_id`, ledger count i OUT source. Follow-up CI još mora proći. | Ne duplirati M05-F002; M6 ledger i M11 nabavka ostaju vlasnicima tih modula. |
| P6 — runtime kapija (nije odobren D-047) | Ostaje budući release paket; ne izvršavati P6-specifični migration/RLS preflight ili pilot u ovom radu. Uobičajene provjere potrebne da se dokažu P1/P5 ostaju dozvoljene. | Nije dio trenutne implementacije. | Ne zaključivati iz postojanja testa; deploy/pilot tek nakon zasebnog odobrenja i vlasnikove saglasnosti. |

## ODLOŽENO

- M05-F002 ostaje jedini nalaz za prijem OPEN fault-a; M9 testira odobreni fault handoff, ne ponavlja M5 audit.
- Pisanje u `machines.meter_value` naspram `machine_meter_readings` je M5 handoff; M9 ovdje bilježi zavisnost i testni ugovor, ne mijenja M5 kod.
- M6 ledger/storno/scope, M11 skladište/nabavka i M12 dostava/rangiranje Pregleda ne ulaze u M9 popravku.
- `serviceAttention` vraća `null` izvan COMPANY scope-a; specifikacija ne definiše opseg kartice. Razriješiti prema M09 zahtjevu i assignment-filterisanom `preventive_due`; do tada nije nalaz.
- Spec 09 §§1.3/5 dodjeljuje proširenje skladišta M10, a INVENTAR M11 (M10 je dnevnik/HSE). Potvrditi vlasništvo i uskladiti referencu; bez M9 kodne izmjene.
- U završnom `00-UKRSTENO.md` dodati **„zajednički obrasci“** za M05-F001, M09-F001–F003 i M08 handoff cijena/odobrenja; ne kopirati nalaze među modulima.
- Nova vrsta komponente, approval inbox ili dijalog nosi `UI-ODOBRENJE`; postojeći ekrani su dovoljni za testnu specifikaciju.
