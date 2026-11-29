# M06 — Projekti: statički audit finansijskog opsega

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**Normativno:** [specifikacija 06](../../specs/06-projekti-budzet-troskovi.md) §1.3, §1.7–1.8 i §3; `ODLUKE.md` (D-041). Pregled je ograničen na finansijske read putanje, PROJECTS opseg i WORKDAY iznos; faze, predmjer, zatvaranje i ostali M6 tokovi nisu u cijelosti revidirani.

## Opseg i dokazni standard

Pregledani su GET putanje za projektni ledger, budžet, predmjer i profitabilnost, pripadajući server servisi, dozvole, ručni trošak i postojeći ankeri za projektni scope. Testovi, lint/build, DB/preflight, deploy i pilot nisu pokrenuti; statički dokaz ne predstavlja runtime provjeru.

## Planirano naspram postojećeg

- Spec 06 definiše `cost_entries` kao ledger svih izvora, uključujući `WORKDAY`; GET rute koriste `projects.costs.view`. Dozvola uključuje `PROJECT_MANAGER`.
- D-041 zahtijeva da PM finansije prate sesijski `PROJECTS` opseg. Rute za ledger, budžet, predmjer i profitabilnost predaju servisima samo user, firmu i role; `scope`/`projectIds` se ne prosljeđuju. `guard()` provjerava sesiju i rolu, ne projektni scope.
- M6 migracija uključuje `FORCE RLS`, ali `tenant_isolation` za finansijske tabele provjerava samo `company_id = app.company_id`. `withCompany()` postavlja samo firmni kontekst; RLS ne ograničava projekte po dodjeli.
- Ručni trošak je zaseban kontrolni primjer: `createManualCost()` provjerava `scope` i `projectIds`, a njegova ruta ih prosljeđuje. To ne štiti read putanje.
- M6 ledger API vraća `WORKDAY` redove sa iznosom; spec 06 izračunava trošak rada iz sati i satnice. Spec 07 kaže da PM/šef vide sate, nikad iznose; vlasnik još nije odlučio kako se to pravilo primjenjuje na M6 finansijski prikaz.
- Postojeći test provjerava PROJECTS scope za listu i detalj projekta, a test troškova ACCOUNTANT pregled i zabranu ručnog knjiženja; nema odgovarajućeg PM scope testa za finansijske rute.

## Privremeni nalazi

M06-F001 | S1 privremena | PM sa `PROJECTS` opsegom može čitati finansije drugog projekta iste firme; API, servisi i RLS nemaju projektni scope. | Dokaz: `v2/apps/web/src/server/guard.ts:16-60`; `v2/apps/web/src/server/cost-entry-service.ts:1180-1215`; `v2/packages/db/migrations/20261124170100_f5_2_ledger_budzet/migration.sql:637-647`. | Prijedlog: provesti i testirati sesijski scope na M6 read putanjama.

## Kontrole i otvorena pitanja

- Sve pregledane finansijske read rute imaju `projects.costs.view` i firmni kontekst; to ne provodi PM-ov uži PROJECTS opseg unutar iste firme.
- Ručni `POST /api/costs/manual` već provjerava sesijski opseg; ne zaključivati da ista kontrola postoji na GET rutama.
- PM sa `scope=COMPANY` ostaje nerazriješen. Ne zaključivati da vidi sve finansije niti da je automatski zabranjen.
- Vidljivost pojedinačnog iznosa `WORKDAY` i njegovog doprinosa zbiru ostaje nerazriješena vlasnička odluka; ne izvoditi zaključak iz samog `projects.costs.view`.
- Izolacija druge firme i neprijavljen zahtjev nisu zamjena za test PROJECTS scopea unutar firme. Nijedan test nije pokrenut.

Nije mijenjan poslovni kod, specifikacija, migracija, test ili UI. Implementacija ostaje iza **`KREĆEMO U KODIRANJE: 6`**.
