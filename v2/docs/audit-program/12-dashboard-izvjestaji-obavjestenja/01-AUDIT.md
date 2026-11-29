# M12 — Dashboard, izvještaji i obavještenja: statički audit

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **HEAD prije M12 dokumenata:** `0959cbf1cc36d8d009d163ae445e5eca77f6afe6` (poslije M11 audit dokumenata). **Normativno:** [specifikacija 12](../../specs/12-dashboard-izvjestaji-obavjestenja.md) §§1–4. Spec označen ZAKLJUČANO (2026-11-23). `origin/pilot-ready` nije pronađen; baseline deploya/produkcijske šeme nije potvrđen.

## Opseg i dokazni standard

Statički su pregledani Pregled, rizični projekti, akcione liste, podsjetnici/worker, obavještenja, izvještaji/poslovi, health, pretraga, sati i gorivo kao povezani M12 web prikazi/API-ji. Mobilna aplikacija, v1 i infrastruktura nisu auditirani. M1–M11 nisu ponovo auditirani; susjedni moduli su samo granica ili testni anker. Testovi, lint aplikacije, build, DB/RLS probe, deploy i pilot nisu pokrenuti. Poslovni kod nije mijenjan.

## Planirano naspram postojećeg

- `/pregled` prikazuje akcije i rizične projekte. `dashboard.view` uključuje PM/ACCOUNTANT; risky API agregira budžet, maržu i PENDING trošak firmnih projekata, ali ruta ne prosljeđuje `scope/projectIds` (`v2/apps/web/src/app/api/dashboard/risky-projects/route.ts:13-19`; `v2/apps/web/src/server/pregled-risky.ts:32-66`; dozvola: `v2/apps/web/src/server/permissions.ts:342`).
- Brojanje/lista akcija filtriraju nabavke, situacije, sporne račune i PENDING troškove po projektu. `expiring_guarantees` je globalna OWNER akcija samo uz `COMPANY`; SQL nema projektni filter. U `PROJECTS` se akcija sakrije, ne vraća firmni spisak (`v2/apps/web/src/server/dashboard-actions.ts:22,45-55`; `v2/apps/web/src/server/dashboard-action-lists.ts:15,44-53`).
- Reminder worker obrađuje `obligations` (i rokove tendera) te održavanje. Njegov query nema HSE mjere ni tender checklist garancije; alternativni izvori nisu isključeni (`v2/apps/worker/src/reminders-scan.ts:110-142,258-359`; spec 12 §1.3).
- Izvještaji koriste `reports.view` i `export.data`; poslovi snimaju opseg, a izvršenje/preuzimanje ponovo provjerava članstvo i presijeca dozvole. Testovi su pregledani, ne pokrenuti (`v2/apps/web/src/server/report-job-create.ts:33-47`; `v2/apps/web/src/server/report-job-actor.ts:24-47`; `v2/apps/web/src/server/report-job-execution.ts:26-56`; `v2/apps/web/src/server/report-job-download.ts:15-22`; `v2/apps/web/src/server/report-job-permissions.test.ts`).
- Pretraga traži sesiju, validira upit i ograničava rezultate firmom/tabelama; obavještenja se listaju/označavaju pročitano po korisniku/rolama i firmi. Health ruta traži `users.manage`; eksport sati koristi `payroll.hours.export` i vidljive projekte. Gorivo koristi opseg aktivnosti mašine i dozvolu cijene. Statička provjera, bez API izvršenja.
- M11 daje izvorne podatke za nabavku/situacije/minimum; M12 ih prikazuje kroz Pregled/podsjetnike, ne mijenja ledger. HSE akcije pripadaju M10; tender checklist M8. M12 je samo granica za agregaciju obavještenja, ne vlasnik tih tokova.

## Privremeni nalazi

M12-F001 | S1 privremena | `risky-projects` vraća budžet, maržu i PENDING trošak svih aktivnih firmnih projekata, bez provjere `PROJECTS` dodjele. | Dokaz: `v2/apps/web/src/app/api/dashboard/risky-projects/route.ts:13-19`; `v2/apps/web/src/server/pregled-risky.ts:32-66`; `v2/apps/web/src/server/permissions.ts:342`. | Prijedlog: potvrditi PM/ACCOUNTANT scope; ako je projektni, filtrirati `ctx.projectIds` i testirati p1/p2 te `COMPANY`.

M12-F002 | S2 privremena | `expiring_guarantees` je globalna OWNER akcija samo u `COMPANY`; u `PROJECTS` se sakriva, a SQL nema projektni filter. Možda je to namjerno za firmne garancije. | Dokaz: `v2/apps/web/src/server/dashboard-actions.ts:22,45-55`; `v2/apps/web/src/server/dashboard-action-lists.ts:15,44-53`. | Prijedlog: potvrditi treba li OWNER-u projektna lista garancija; ne uklanjati globalni pristup bez namjere.

M12-F003 | S2 privremena | Pregledani reminder worker skenira obaveze i održavanje, bez HSE akcija ili tender checklist garancija. Alternativni reminder izvor nije isključen. | Dokaz: `v2/apps/worker/src/reminders-scan.ts:110-142,258-359`; spec 12 §1.3. | Prijedlog: zatvoriti call graph za oba izvora i testirati raspored, primaoce i deduplikaciju po roku.

## Testni ankeri, provjere i granice

- Testni ankeri su pročitani, ne izvršeni: `v2/apps/web/src/server/data-health.integration.test.ts:82-140` (dashboard/akcione liste), `report-job-permissions.test.ts`, `report-job-read.integration.test.ts`, `notification.integration.test.ts`, `v2/apps/web/src/app/api/search/route.test.ts`, `v2/apps/worker/src/company-ids.integration.test.ts` i `hours-export.integration.test.ts`.
- Nema ciljanog `PROJECTS` testa za `/api/dashboard/risky-projects`, ni testa koji provjerava garancije za `expiring_guarantees`. Za svaki dashboard signal brojanje i detaljna lista treba da dijele opseg.
- M12→M06: KPI/Budget views su read-model; M6 je vlasnik `cost_entries`, projekata, budžeta i kalkulacija. M12 ne radi ponovno izračunavanje izvora.
- M12→M7/M8: HSE akcije i tender checklist/garancije izvor su susjednih modula; samo reminder agregacija unutar M12. Ne auditirati njihove poslovne tokove ovdje.
- M12→M10: HSE dnevnik je source of truth za HSE akcije; auditu M10 pripadaju expiry/status mutation, M12 reminder delivery.
- M12→M11: minimum, pending purchase, invoice mismatch, subcontract statement/guarantee izvori su M11; M12 action/count view ih projicira.
- M12→M05: fuel/hour views po scopeu su read-only prikazi; gorivo i sati ostaju izvorni moduli.
- Ostaje nepoznato: efektivni grants/RLS u ciljnoj bazi, deployed commit, actual scheduler cadence, worker retry/dead-letter ponašanje i runtime recipient privacy. Ne tvrdim da su sigurni bez probe.
