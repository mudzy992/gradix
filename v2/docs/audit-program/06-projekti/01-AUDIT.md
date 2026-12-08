# M06 — Projekti: audit i S2 dokaz projektnog opsega

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova S0:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**S2 status:** implementacija i kodne provjere završene. Run `47679334406` / SHA `2e1ea397770850b8e619709b63c9a6d2ca95f2ab` ima GitHub metadata success; vlasnik javlja da je vizuelni pregled na Coolifyju prošao. M06-F001 čeka vlasnikovu potvrdu zatvaranja. M06-F002 ostaje PRIVREMENI S2 do vlasnikove potvrde.

Detaljni logovi nisu provjereni (API EOF); širi RLS runtime nije provjeren. Prema vlasniku, staging je deployan na `8fcbaa9`, seed je prošao, pilot nije u upotrebi. Ishodi: [04-MATRICA.md](04-MATRICA.md), [M06-DB-DOKAZ.md](M06-DB-DOKAZ.md).

**Normativno:** [specifikacija 06](../../specs/06-projekti-budzet-troskovi.md) §1.3, §1.7–1.8 i §3; `ODLUKE.md` D-041 i D-043. Pregled obuhvata finansijske GET rute i M6 pisane rute za projekte, troškove, budžet, predmjer, zadatke i dodjele. Poslovna pravila svake faze nisu u cijelosti revidirana.

**Putanje:** API reference su relativne prema `v2/apps/web/src/app/api/`, serverske prema `v2/apps/web/src/server/`, osim gdje je naveden puni put.

## Opseg i dokazni standard

S2 pokriva sesijski `scope`/`projectIds` u API i servisnom sloju za M06 finansijska čitanja/pisanja, projektne izmjene i faze; postojeći RBAC je očuvan.
Unit/service, web i mobilne provjere, lint, typecheck i web build su izvršeni (ishodi niže i u [04-MATRICA.md](04-MATRICA.md)).
Ciljani M06 integracioni fajl pokrenut je na PostgreSQL 16.16: nakon ispravke prošlo je 7/7 testova. Ostalih osam DB komandi, RLS izvan ovog testa, deploy i pilot nisu provjereni.

Lokalni DB setup, Windows `psql` napomena i pojedinačne komande su u [M06-DB-DOKAZ.md](M06-DB-DOKAZ.md). `REQUIRE_DB_TESTS=1` čini preskočen DB test greškom; varijable iz `dev-up.sh` u novom shellu treba postaviti ponovo.

## S0 stanje prije implementacije

- Spec 06 vodi `cost_entries` kao ledger svih izvora, uključujući `WORKDAY`; pregled finansija koristi `projects.costs.view`, dozvolu koju imaju OWNER, ADMIN, PROJECT_MANAGER i ACCOUNTANT.
- D-041 traži da PM finansijski pregled prati sesijski `PROJECTS` opseg. D-043 dodatno nalaže da PM sa `scope=PROJECTS` mijenja budžet samo za projekte iz `ctx.projectIds`.
- GET `/api/costs`, `/api/projects/:id/costs`, `/budget`, `/boq` i `/profitability` ne prosljeđuju `scope`/`projectIds`; ID u filteru ili putanji nije autorizacijski dokaz. Pregledani servisi koriste ulogu i firmu/projektni ID, bez PROJECTS provjere.
- `POST /api/projects/:id/budget` dopušta PM-u `projects.budget.manage`, ali ruta i `reviseBudget()` ne primaju ni provjeravaju sesijski scope. Upis je ograničen na projekat iste firme, ne na dodijeljene projekte.
- `POST /api/costs/:id/reverse` dopušta PM-u `projects.costs.book`; ruta izostavlja scope, a `reverseCost()` dohvaća red po firmi i ID-u bez provjere `project_id` prema sesiji.
- Kontrolni primjeri postoje: ručni trošak prosljeđuje scope/ID-jeve i odbija cilj izvan opsega; dodjele, zahtjevi za iznimku i task tokovi prenose sesijski kontekst i provode ga servisno.
- `PATCH /api/projects/:id` prosljeđuje scope, ali `updateProject()` ga ne provjerava. Ta i ostale `projects.manage` pisane rute dozvoljene su samo OWNER/ADMIN; PM nema tu dozvolu. Nisu dio PM scope propusta.
- Finansijski RLS iz F5 koristi `FORCE RLS` i predicate po `app.company_id`; nema projektni predicate. PROJECTS ograničenje, gdje postoji, provodi se u API/servisu, ne DB pravilom.
- Postojeći ankeri pokrivaju osnovni PROJECTS pregled projekta, Accountantov pregled/troškovnu zabranu i opći task scope. Nema ciljanog PM PROJECTS testa za budžet, storno, ručni trošak ni pisane rute dodjele.

## S0 pisana putanja i scope check (prije implementacije; putanje:linije)

- **Budžet, nedostaje scope:** `projects/[id]/budget/route.ts:53-69` šalje samo user/company/roles; `project-budget-service.ts:336-350,375-419` provjerava dozvolu i projekat iste firme, pa upisuje reviziju. `projects.budget.manage` uključuje PM (`permissions.ts:308-309`).
- **Storno troška, nedostaje scope:** `costs/[id]/reverse/route.ts:19-37` ne šalje scope; `cost-entry-service.ts:808-849` traži ledger red po company+ID i ne poredi njegov `project_id` sa `ctx.projectIds`.
- **Ručni trošak, kontrola postoji:** `costs/manual/route.ts:24-40` prosljeđuje scope/ID-jeve; `cost-entry-service.ts:1075-1095` odbija nedodijeljeni projekat prije upisa. DB nema PROJECTS RLS.
- **Dodjele i iznimke, kontrola postoji:** `projects/[id]/assignments/route.ts:45-65` i `projects/[id]/assignments/[assignmentId]/route.ts:11-37` prosljeđuju scope; `project-service.ts:581-613,804-841` provjerava cilj. `projects/[id]/override-requests/route.ts:44-64` i `projects/[id]/override-requests/[requestId]/route.ts:15-39` prosljeđuju scope; `project-service.ts:1052-1075,1199-1235` provjerava projekat/zahtjev.
- **Zadaci, kontrola postoji:** `tasks/route.ts:52-68`, `tasks/[id]/route.ts:14-46` i `tasks/[id]/comments/route.ts:42-65` prosljeđuju kontekst. `task-scope.ts:14-29` i `task-service.ts:202-214,273-275,357-373` ograničavaju čitanje/izmjenu/komentar. PM može mijenjati samo status i komentarisati; kreiranje zadatka traži `projects.manage`.
- **Izmjena projekta/status:** `projects/[id]/route.ts:40-60` šalje scope, ali `project-service.ts:386-400` ga ne koristi; ruta traži `projects.manage` (`permissions.ts:110`, OWNER/ADMIN).
- **Zatvaranje/ponovno otvaranje:** `projects/[id]/close/route.ts:20-36` i `projects/[id]/reopen/route.ts:19-37` ne šalju scope; `project-finance-service.ts:568-579,660-677` provjerava samo `projects.manage` i firmu. PM nema dozvolu.
- **Faze, zavisnosti i napredak:** `projects/[id]/phases/route.ts:50-90`, `projects/[id]/phase-dependencies/route.ts:14-30`, `projects/[id]/progress/route.ts:20-36` i `projects/[id]/progress-source/route.ts:19-35` ne šalju scope. `project-phase-service.ts:206-213,273-280,357-365,417-425` i `project-finance-service.ts:190-199` traže `projects.manage`, samo OWNER/ADMIN.
- **Predmjer i aneksi:** `projects/[id]/boq/route.ts:42-61`, `projects/[id]/amendments/route.ts:42-58` i `projects/[id]/amendments/[amendmentId]/route.ts:14-31` ne šalju scope. Servisi (`project-finance-service.ts:128-142,303-317,390-407`) traže `projects.manage`, samo OWNER/ADMIN.
- **Novi projekat/uvoz:** `projects/route.ts:46-64` traži `projects.manage`; `createProject()` ne prima ciljni ID za scope check. `imports/apply/route.ts:19-69` za `kind=projects` traži `workers.manage` i ne šalje scope; `import-service.ts:567-573` upisuje/ažurira projekte firme. Obje dozvole su OWNER/ADMIN.
- **Šifarnik kategorija:** `cost-categories/route.ts:34-48` i `project-budget-service.ts:84-98` ne koriste projectIds; ovo je firmna konfiguracija bez ciljnog projekta, a `projects.costs.manage` uključuje PM. D-043 ne odlučuje ovaj company-wide tok.
- Ručni trošak approve/reject (`/api/costs/manual/[id]/approve|reject`) pripada M11; generički `/api/attachments/**` je zajednički M1 i ima entitet `PROJECT`. Granice su povezane u `00-VEZE.md`, bez audita tih modula.

## S2 implementacija i crveno → zeleno dokaz

- `v2/apps/web/src/server/project-scope.ts` je zajednički server-side helper. `scope` i `projectIds` dolaze samo iz `guard(...).ctx`; `PROJECTS` liste koriste vezani `ANY($n::text[])`, prazan skup daje `FALSE`, a COMPANY nema novi filter. ID iz zahtjeva sam po sebi nije grant.
- Obrazac je preuzet iz postojećeg `task-scope.ts` i `obligation-scope.ts`: sesijski ID-jevi kao gornja granica, filter na listama i eksplicitno odbijanje pojedinačnog cilja. Za poznat projekat drugog scopea koristi se `FORBIDDEN`; nepostojeći/tuđi tenant ostaje `NOT_FOUND` prema postojećem ugovoru.
- Finansijska čitanja prenose scope za ledger (`/api/costs`, `/projects/:id/costs`), budžet, BOQ, anekse i profitabilnost; projektne liste, sažeci i CSV izvoz su filtrirani istim sesijskim skupom.
- Finansijska pisanja provjeravaju scope za reviziju budžeta, ručni trošak i storno. Scope je dodan i u servisne putanje BOQ/aneksa/progress-source, izmjenu projekta, faze/zavisnosti/napredak te zatvaranje i ponovno otvaranje. Zatvaranje/ponovno otvaranje odbijaju prije `FOR UPDATE`; out-of-scope budžet i storno prije upisa, revizije, audita ili obavještenja.
- Postojeći `projects.manage`, `projects.budget.manage` i `projects.costs.book` role gateovi nisu prošireni. `ACCOUNTANT` ostaje čitač, ne knjiži ručni trošak. UI prazna stanja razlikuju prazan sesijski opseg od filtera; nema novih komponenti/obrazaca.
- Nisu mijenjani `amount` payload, PM `COMPANY` pravilo, WORKDAY iznosi, ugovori, šema baze ni piloti.
- Na originalnom S0 kodu (`739b27a`) crveni testovi su reprodukovali nalaz: ledger filter nije vratio `FORBIDDEN`; budžet je vratio snapshot; storno je vratio `OK`; project update je vratio projekat; faze su vratile rezultat umjesto odbijanja. Zasebni baseline testovi zatvaranja i ponovnog otvaranja takođe su pali (`Close` vratio snapshot, `reopen` `CONFLICT`, ne `FORBIDDEN`). Originalne servisne datoteke su vraćene nakon poređenja.
- Nakon podjele testova: `m06-project-scope.read.test.ts`, `.write.test.ts` i `.lifecycle.test.ts` — 3 fajla, 10 passed. `m06-project-scope.integration.test.ts` sadrži registar i šest DB testova; M06-F002 baseline je pao (200, `comments: []`), a nakon ispravke svih 7 testova prolazi (0 skipped).
- Raniji fokusirani M06/projekat UI skup (prije DB runa): 10 fajlova prošlo, 8 preskočeno; 41 test prošao, 107 preskočeno. U integracionom fajlu prošao je 1 ne-DB test, a šest DB testova bilo je preskočeno.
- Konačni web paket: 100 fajlova prošlo, 79 preskočeno; 466 testova prošlo, 556 preskočeno. PostgreSQL test-runner: 7 prošlo, 0 palo, 556 preskočeno. DB zaključci i nuspojave ostaju runtime-neprovjereni.

### P5 — ostale izvršene provjere

- Web `typecheck`, root `lint`, web `build` i `test:a11y` prošli; a11y: 44 fajla / 202 testa. Produkcijski `@gradix/web build` ponovo je prošao 2026-11-27; ostalo je samo upozorenje da je `baseline-browser-mapping` podatak zastario. `@gradix/contracts check` javio je da je `openapi.json` ažuran.
- Mobile `typecheck` prošao; mobilni testovi 129 prošli, uz 24 screen testa također prošla. `check-cycles` nije našao cikluse u webu ni mobileu.
- `check-tenant-sql` prošao: 1412 `.query` poziva; DB katalog/unakrsna provjera preskočena bez URL-a/`psql`-a. `check-matrix-parity`: 0 grešaka, 1 upozorenje (R1 lista staje prije R3–R7).
- `check-application-coverage`: 0 grešaka, 4 upozorenja za funkcije planirane, ali neimplementirane. `db:types:check` nije mogao proći jer nedostaje `DATABASE_URL`; `dev-up.sh` nije pokrenuo bazu jer Docker nije dostupan.
- `audit-lint --all` prošao je za 62 dokumenta; `git diff --check` je čist.
- Workspace `corepack pnpm test` pao je u Turbo-u (`Unable to find package manager binary`); web paketni test-runner je prošao kao gore. Root `db:types:check` wrapper također ne nalazi `pnpm`, pa je direktna DB provjera pokušána i zaustavljena zbog nedostajućeg URL-a.

## Privremeni nalazi i S2 dispozicija

M06-F001 | S0 privremeni; čeka vlasnikovu potvrdu zatvaranja | PROJECTS opsega propust protiv D-041/D-043. | Dokaz: `project-scope.ts`, CI run `47679334406` (metadata success); vlasnik javlja da je Coolify vizuelni pregled prošao; detaljni log nije provjeren (EOF).
M06-F002 | PRIVREMENI S2 do vlasnikove potvrde | GET komentara zadatka van PM PROJECTS opsega vraćao je 200 uz `comments: []`, ne 404 `NOT_FOUND`; uz seed komentar B tijelo je i dalje prazno. | Dokaz: baseline u `M06-DB-DOKAZ.md`; popravka u `task-service.ts` i `tasks/[id]/comments/route.ts`.

## Kontrole i otvorena pitanja

- Prvobitni S0 razlog iz `RULES.md` §4: opseg protivno D-041/D-043 obuhvata finansijsko čitanje, budžetski upis i storno.
- Projektni GET i pisani scope ne oslanjaju se na DB RLS; tenanta štiti `withCompany`/RLS, a PROJECTS skup mora provjeriti API/servis.
- PM `scope=COMPANY` i WORKDAY iznosi nisu odobreni; ne širiti pristup niti mijenjati payload bez vlasnikove potvrde.
- M06-F001 ima CI dokaz u run `47679334406`; vlasnik javlja da je vizuelni pregled prošao. Nalaz čeka vlasnikovu potvrdu zatvaranja.

## Otvorene odluke za M06 (nisu odobrene)

Preporuke su restriktivne i nisu odluke; ništa se ne mijenja prije vlasnikove potvrde.

| Pitanje | Restriktivna preporuka |
|---|---|
| PM `scope=COMPANY` finansijski pregled | Ne širiti PM pristup izvan dodijeljenih `PROJECTS`; bez odobrenja ne otvarati firmni finansijski pregled. |
| Pojedinačni/agregatni `WORKDAY` iznosi | Sakriti WORKDAY iznose PM-u u prikazu i agregatima; ne izvoziti ih do odobrenja. |
| P4 — iznosi | P4 ostaje odgođen; ne mijenjati `amount` payload, UI ni export prije odobrenja. |
