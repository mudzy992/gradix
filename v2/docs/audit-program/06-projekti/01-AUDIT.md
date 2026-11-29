# M06 — Projekti: statički audit finansijskog i pisanog opsega

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**Normativno:** [specifikacija 06](../../specs/06-projekti-budzet-troskovi.md) §1.3, §1.7–1.8 i §3; `ODLUKE.md` D-041 i D-043. Pregled obuhvata finansijske GET rute i M6 pisane rute za projekte, troškove, budžet, predmjer, zadatke i dodjele. Poslovna pravila svake faze nisu u cijelosti revidirana.

**Putanje:** API reference su relativne prema `v2/apps/web/src/app/api/`, serverske prema `v2/apps/web/src/server/`, osim gdje je naveden puni put.

## Opseg i dokazni standard

Provjereno je statičko prosljeđivanje sesijskog `scope`/`projectIds`, servisni scope check, RBAC i tenant-only RLS za relevantne GET/POST/PUT/PATCH rute. Testovi, aplikacijski lint/build, DB/preflight, deploy i pilot nisu pokrenuti; `DATABASE_URL` i `DATABASE_ADMIN_URL` nisu postavljeni, pa nema runtime dokaza.

## Planirano naspram postojećeg

- Spec 06 vodi `cost_entries` kao ledger svih izvora, uključujući `WORKDAY`; pregled finansija koristi `projects.costs.view`, dozvolu koju imaju OWNER, ADMIN, PROJECT_MANAGER i ACCOUNTANT.
- D-041 traži da PM finansijski pregled prati sesijski `PROJECTS` opseg. D-043 dodatno nalaže da PM sa `scope=PROJECTS` mijenja budžet samo za projekte iz `ctx.projectIds`.
- GET `/api/costs`, `/api/projects/:id/costs`, `/budget`, `/boq` i `/profitability` ne prosljeđuju `scope`/`projectIds`; ID u filteru ili putanji nije autorizacijski dokaz. Pregledani servisi koriste ulogu i firmu/projektni ID, bez PROJECTS provjere.
- `POST /api/projects/:id/budget` dopušta PM-u `projects.budget.manage`, ali ruta i `reviseBudget()` ne primaju ni provjeravaju sesijski scope. Upis je ograničen na projekat iste firme, ne na dodijeljene projekte.
- `POST /api/costs/:id/reverse` dopušta PM-u `projects.costs.book`; ruta izostavlja scope, a `reverseCost()` dohvaća red po firmi i ID-u bez provjere `project_id` prema sesiji.
- Kontrolni primjeri postoje: ručni trošak prosljeđuje scope/ID-jeve i odbija cilj izvan opsega; dodjele, zahtjevi za iznimku i task tokovi prenose sesijski kontekst i provode ga servisno.
- `PATCH /api/projects/:id` prosljeđuje scope, ali `updateProject()` ga ne provjerava. Ta i ostale `projects.manage` pisane rute dozvoljene su samo OWNER/ADMIN; PM nema tu dozvolu. Nisu dio PM scope propusta.
- Finansijski RLS iz F5 koristi `FORCE RLS` i predicate po `app.company_id`; nema projektni predicate. PROJECTS ograničenje, gdje postoji, provodi se u API/servisu, ne DB pravilom.
- Postojeći ankeri pokrivaju osnovni PROJECTS pregled projekta, Accountantov pregled/troškovnu zabranu i opći task scope. Nema ciljanog PM PROJECTS testa za budžet, storno, ručni trošak ni pisane rute dodjele.

## Pisana putanja i scope check (statički; putanje:linije)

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

## Privremeni nalazi

M06-F001 | S1 privremena | PM sa `PROJECTS` opsegom čita i piše finansije drugog projekta iste firme. GET, budžetski POST i storno ne provode `ctx.projectIds`; budžet i storno su isti nalaz, ne zasebni. | Dokaz: `app/api/costs/route.ts:21-36`; `app/api/projects/[id]/budget/route.ts:53-69`; `server/project-budget-service.ts:336-350`; `app/api/costs/[id]/reverse/route.ts:19-37`; `server/cost-entry-service.ts:808-849`. | Prijedlog: scope helper za GET/POST; integracioni test.

## Kontrole i otvorena pitanja

- Procjena prema A.2: S1 privremena, ne S0. Štetan budžetski/ledger upis unutar firme je moguć; nema dokaza o cross-company curenju, zaobilaženju role ili pokvarenom obračunu novca.
- Projektni GET i pisani scope ne oslanjaju se na DB RLS; tenanta štiti `withCompany`/RLS, a PROJECTS skup mora provjeriti API/servis.
- PM `scope=COMPANY` i dalje nije odlučen za finansijski pregled. D-043 uređuje samo PM-a sa `scope=PROJECTS` na POST budžeta; ne proširivati to na COMPANY bez odluke.
- Vidljivost pojedinačnog i agregatnog `WORKDAY` iznosa ostaje vlasnička odluka iz D-041/spec 07; ne zaključivati iz samog `projects.costs.view`.
- Testovi nisu pokrenuti; matrica bilježi nedostajuću PM PROJECTS regresiju. Aplikacijski kod, testovi i migracije nisu mijenjani; implementacija je iza **`KREĆEMO U KODIRANJE: 6`**.
