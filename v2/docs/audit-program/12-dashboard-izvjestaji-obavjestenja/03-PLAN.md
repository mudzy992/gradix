# M12 — Plan verifikacije i popravke

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 12](../../specs/12-dashboard-izvjestaji-obavjestenja.md).

**Status:** statički audit. Nema izvršenih testova, lint-a aplikacije, builda, DB/RLS probe, deploya ni pilota. Nema izmjene poslovnog koda. Kod počinje samo nakon vlasnikove fraze **`KREĆEMO U KODIRANJE: 12`**.

## Redoslijed i izlazi

| Paket | Aktivnost | Kriterij izlaza | Kapija / rizik |
|---|---|---|---|
| A0 — baseline | `origin/pilot-ready` nije pronađen. Potvrditi ciljnu granu/release i primijenjene migracije; statički pregledani kod je na baselineu opisanom u `01-AUDIT.md`. | Zabilježiti ref aplikacije, DB migration ledger i konfiguraciju workera. | Bez potvrđenog refa nema tvrdnje o deployu ili produkciji. |
| A1 — odluke | Vlasnik određuje `risky-projects` opseg/role (F001), da li je tender garancija globalna ili projektna (F002), i očekivani izvor/primaoce HSE i tender-checklist podsjetnika (F003). | Odluke upisati u `ODLUKE.md`, pa tek onda mijenjati permission, scope ili reminder tok. | Ne širiti pristup niti mijenjati obavještenja na osnovu pretpostavke. |
| P1 — risk API scope | Uskladiti guard, route, `listRiskyProjects`, agregat i detaljnu listu s dogovorenim `COMPANY`/`PROJECTS` opsegom. | OWNER/ADMIN firma; PM dodijeljen p1 vidi p1, ne p2; ACCOUNTANT prema odluci; `SELF`, druga firma i anoniman odbijeni/izolovani. | M12-F001, S1 privremena; finansijski metapodaci. |
| P2 — garancije | Nakon A1, uskladiti count i action list za `expiring_guarantees` s vlasničkom klasifikacijom. | Test `COMPANY` i `PROJECTS`; broj = broj redova; svaki red vodi na važeći tender i dozvoljen scope. | M12-F002, S2 privremena. Ne uklanjati `global:true` dok se ne potvrdi namjera. |
| P3 — reminder izvori | Trasirati `reminders.scan` scheduler, tenant context, query, prag, primalac, `notify()` i retry za HSE mjere/tender checklist garancije. | Za svaki dogovoreni izvor: test dospjelog/riješenog roka, 15-min prolaza, deduplikacije, pogrešnog tenanta i primaoca. | M12-F003, S2 privremena; ne zaključiti odsustvo dok se ne provjere alternativni workeri/feedovi. |
| P4 — izvještaji/poslovi | Regressirati `reports.view`, `export.data`, izvorne dozvole, filtere, `PROJECTS` opseg, generisanje, attachments, worker, preuzimanje i promjenu prava. | Test sinhronih PDF/XLSX sedam ključeva; job snapshot/recheck/revoke; drugi tenant/requestor ne može preuzeti; greška adaptera ne pošalje lažni success. | M06/M5/M7/M8/M10 su izvorni vlasnici brojeva; M12 ne pravi paralelni izvještajni ledger. |
| P5 — inbox, pretraga, health i izvozi | Provjeriti `notify()`/dedupe/retenciju/provider fallback; search dozvole i literalni upit; `data_health`; hours/fuel export. | Tenant, role, scope, filteri i linkovi provjereni na serveru; email bez providera ostaje in-app; health ne izlaže tenant red. | Mobilna aplikacija, v1 i infra su van ovog web audita. |
| P6 — release gate | Poslije A0–P5 pokrenuti ciljane testove, `pnpm check-tenant-sql`, OpenAPI/ROUTES provjere, audit lint, typecheck i build; izvršiti DB/RLS probe na izolovanoj bazi. | Sačuvati tačne komande, izlaze, migration ledger, worker schedule i CI ref. Tek nakon prolaza dogovoriti pilot po roli. | Nijedna provjera nije pokrenuta u ovom auditu; nalaz se ne zatvara statičkim pregledom. |

## Testni redoslijed

1. `v2/apps/web/src/server/data-health.integration.test.ts` — dashboard role, akcione liste, opseg, pretraga i izvještaji.
2. `v2/apps/web/src/server/report-job-read.integration.test.ts`, `report-job-permissions.test.ts`, `report-job-execution.integration.test.ts` i `report-job-flow.integration.test.ts` — snapshot, izvršenje i download.
3. `v2/apps/web/src/server/notification.integration.test.ts` i `v2/apps/web/src/app/api/search/route.test.ts` — inbox i pretraga.
4. `v2/apps/web/src/server/hours-export.integration.test.ts`, `v2/apps/worker/src/company-ids.integration.test.ts`, `jobs.test.ts` i `reports-scheduled.test.ts` — povezani exports, tenant i worker.

Testni fajl postoji ≠ test je prošao. Potom ponoviti anoniman, druga firma, sve role, `COMPANY`, `PROJECTS` i `SELF` slučajeve u `04-MATRICA.md`.

## Migracije i ODLOŽENO

- M12 migracije/workerski deploy i RLS/grants nisu provjereni na ciljnoj bazi. Ne prepravljati primijenjene migracije; promjena ide aditivno uz FORCE RLS/politike/grants/`privilege-matrix.tsv`/generisanu šemu/preflight.
- **ODLOŽENO (nije dodatni nalaz):** PM akcija `tender_deadlines` je `global:true` i query nema projektni filter (`v2/apps/web/src/server/dashboard-actions.ts:27,45-55`; `dashboard-action-lists.ts:44-53`). Spec kaže tender rokovi u 14 dana, uz PM „moje projekte“ u istoj stavci; razriješiti da li je to firmni ili dodijeljeni scope prije trijaže. Nema ciljanog fixture testa za ovu karticu.
- Mobilna aplikacija, iOS distribucija, app-store tokovi, v1 i infrastrukturni deployment nisu predmet ovog web audita.
- M12-F001 je S1 privremena; M12-F002/F003 S2 privremeni. Do runtime dokaza to su kandidati, ne zaključena produkcijska stanja.
- Nema pokrenutih testova, lint-a aplikacije, builda, DB/RLS probe, deploya ili pilota; ovaj plan nije dokaz ispravnosti.
