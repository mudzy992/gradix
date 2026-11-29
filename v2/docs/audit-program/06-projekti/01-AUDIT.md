# M06 — Projekti: statički audit finansijskog opsega

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**Normativno:** [specifikacija 06](../../specs/06-projekti-budzet-troskovi.md) §1.3, §1.7–1.8 i §3; `ODLUKE.md` (D-041). Pregled je ograničen na finansijske read putanje, PROJECTS opseg i WORKDAY iznos; faze, predmjer, zatvaranje i ostali M6 tokovi nisu u cijelosti revidirani.

## Opseg i dokazni standard

Pregledani su GET putanje za projektni ledger, budžet, predmjer i profitabilnost, pripadajući server servisi, dozvole, ručni trošak i postojeći ankeri za projektni scope. Testovi, lint/build, DB/preflight, deploy i pilot nisu pokrenuti; statički dokaz ne predstavlja runtime provjeru.

## Planirano naspram postojećeg

- Spec 06 definiše `cost_entries` kao ledger svih izvora, uključujući `WORKDAY`; GET rute koriste `projects.costs.view`. Dozvola uključuje `PROJECT_MANAGER`.
- D-041 zahtijeva da PM finansije prate sesijski `PROJECTS` opseg. Rute za projektni trošak, budžet i profitabilnost predaju servisu samo user, firmu i role; `scope`/`projectIds` se ne prosljeđuju.
- `listCostEntries()` filtrira po firmi i ID-ju projekta iz putanje, ali ne provjerava dodjelu iz sesije. `getBudget()`, `getBoq()` i `getProfitability()` također provjeravaju rolu i tenant, ne PM-ov `PROJECTS` opseg.
- Ručni trošak je zaseban kontrolni primjer: `createManualCost()` provjerava `scope` i `projectIds`, a njegova ruta ih prosljeđuje. To ne štiti read putanje.
- M6 ledger API vraća `WORKDAY` redove sa iznosom; spec 06 izračunava trošak rada iz sati i satnice. Spec 07 kaže da PM/šef vide sate, nikad iznose; vlasnik još nije odlučio kako se to pravilo primjenjuje na M6 finansijski prikaz.
- Postojeći test provjerava PROJECTS scope za listu i detalj projekta, a test troškova ACCOUNTANT pregled i zabranu ručnog knjiženja; nema odgovarajućeg PM scope testa za finansijske rute.

## Privremeni nalazi

M06-F001 | S0 privremena | PM sa `PROJECTS` opsegom može preko ID-ja čitati finansije drugog projekta iste firme; GET servisi ne provjeravaju sesijski opseg. | Dokaz: `v2/apps/web/src/app/api/projects/[id]/costs/route.ts:15-33`; `v2/apps/web/src/server/cost-entry-service.ts:1180-1215`; `v2/apps/web/src/server/project-budget-service.ts:192-203`; `v2/apps/web/src/server/project-finance-service.ts:460-509`. | Prijedlog: provjeriti sesijski `scope`/`projectIds` na svim M6 finansijskim GET putanjama.

## Kontrole i otvorena pitanja

- Sve pregledane finansijske read rute imaju `projects.costs.view` i firmni kontekst; to ne provodi PM-ov uži PROJECTS opseg unutar iste firme.
- Ručni `POST /api/costs/manual` već provjerava sesijski opseg; ne zaključivati da ista kontrola postoji na GET rutama.
- PM sa `scope=COMPANY` ostaje nerazriješen. Ne zaključivati da vidi sve finansije niti da je automatski zabranjen.
- Vidljivost pojedinačnog iznosa `WORKDAY` i njegovog doprinosa zbiru ostaje nerazriješena vlasnička odluka; ne izvoditi zaključak iz samog `projects.costs.view`.
- Izolacija druge firme i neprijavljen zahtjev nisu zamjena za test PROJECTS scopea unutar firme. Nijedan test nije pokrenut.

Nije mijenjan poslovni kod, specifikacija, migracija, test ili UI. Implementacija ostaje iza **`KREĆEMO U KODIRANJE: 6`**.
