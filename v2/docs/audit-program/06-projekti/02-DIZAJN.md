# M06 — Projektni scope: ciljni dizajn čitanja i pisanja

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 06](../../specs/06-projekti-budzet-troskovi.md), `ODLUKE.md` D-041 i D-043, [RULES](../RULES.md).

**Status:** prijedlog za vlasničku trijažu; nije odobren za kodiranje. Obuhvata projektni scope na M6 finansijskim readovima i pisanim rutama, te M7 `WORKDAY` vezu.

## 1. Cilj i granice

Za PROJECT_MANAGER-a sa sesijskim `PROJECTS` opsegom, projektni readovi i upisi moraju primijeniti isti `projectIds` iz autentifikovane sesije. ID iz URL-a ili tijela nije grant. D-043 izričito ograničava budžetski POST na te ID-jeve, dopunjujući D-041 o finansijskom pregledu.

Dizajn adresira API/servisnu autorizaciju. Finansijski RLS provjerava samo tenant `company_id`, bez PROJECTS predikata; ne smije se predstavljati kao dodatna scope zaštita. Ostale M6 mutacije `projects.manage` trenutno su OWNER/ADMIN-only. M11 odobravanje ručnog troška i M1 prilozi su povezani cross-module tokovi, ne dio implementacije M06 helpera.

Ne odlučivati da li PM sa `scope=COMPANY` dobija firmni finansijski pregled. Ne odlučivati ni da li PM smije vidjeti pojedinačni `WORKDAY` iznos ili samo agregat. Oba pitanja ostaju vlasnička kapija.

## 2. Uloge i pristup

| Uloga/kontekst | Očekivanje | Granica |
|---|---|---|
| `OWNER`, `ADMIN`, `ACCOUNTANT` sa endpoint dozvolom | Ostanak unutar firme i stvarne endpoint dozvole | Ne izmišljati grants za operacije koje nemaju role |
| `PROJECT_MANAGER`, `scope=PROJECTS` | Finansijski GET/POST ograničiti na ID-jeve iz `ctx.projectIds` | Drugi projekat iste firme odbiti na API; URL ID nije grant |
| `PROJECT_MANAGER`, `scope=COMPANY` | Nerazriješeno za finansijski pregled | D-043 ne odlučuje COMPANY pregled |
| Role bez endpoint dozvole | Odbiti prije čitanja ili pisanja | `FORBIDDEN` |
| Druga firma/neprijavljen | Bez pristupa | Tenant kontekst, autentifikacija i RLS ostaju obavezni |

## 3. API i servisni ugovor

- Za finansijske GET rute, predati `userId`, `companyId`, role, sesijski `scope` i `projectIds` servisima za ledger, budžet, predmjer i profitabilnost. Zbirne upite ograničiti u SQL-u, ne samo u UI-ju.
- Za `POST /api/projects/:id/budget`, provjeriti ciljni ID prema `ctx.projectIds` prije `reviseBudget()`; odbačeni zahtjev ne smije kreirati reviziju. Vratiti stabilan scope greška-kod koji koriste drugi project-scope API-jevi.
- Za `POST /api/costs/:id/reverse`, razriješiti projekat ledger reda, provjeriti ga prema sesijskom skupu, pa tek onda knjižiti storno. Ne vjerovati samo company+cost ID-u.
- Ručni trošak, dodjele, iznimke i task tokovi već prosljeđuju scope; zadržati provjere u servisima i testirati da se ne zaobilaze direktnim API pozivom.
- M6 finansijski RLS ima `FORCE RLS`/tenant politiku po `app.company_id`, bez projektne dodjele. Zadržati tenant uslov; ne tretirati RLS kao PROJECTS kontrolu.
- Za projektne mutacije koje traže `projects.manage` (projekat, zatvaranje, faze, predmjer, aneksi, novi projekat), ne mijenjati postojeće OWNER/ADMIN grants usput. Ako se kasnije dodijele PM-u, helper mora obuhvatiti njihove pisane rute prije rollouta.
- Uvoz projekata (`workers.manage`) i firmni šifarnik kategorija su company konfiguracijski/admin tokovi; ne zamjenjivati njihove dozvole sa projektno usmjerenim PM grantom.
- Ne mijenjati WORKDAY polja/skrivanje iznosa prije odluke iz D-041/spec 07. `scope=COMPANY` ostaje nerazriješen.

## 4. UI i površine

| Površina | Granica dizajna |
|---|---|
| `/ured/projekti/[id]` — pregled, troškovi, budžet, predmjer | Server vraća samo ovlaštene podatke; link/skrivanje nije kontrola |
| `/api/projects/:id/budget` | Svaki direktni POST provjerava isti `ctx.projectIds` kao read scope |
| `/api/costs/:id/reverse`, `/api/costs/manual` | Storno mora provjeriti projekat ciljnog reda; ručni unos zadržava postojeću kontrolu |
| Task, assignment i override API | Zadržati postojeće sesijske scope provjere |
| Izvoz/profitabilnost | Svaka finansijska agregacija koristi isti ovlašteni skup; WORKDAY iznosi čekaju odluku |

Ne uvoditi novi ekran ili obrazac bez `UI-ODOBRENJE`. UI test nije zamjena za API test.

## 5. Vlasnička pitanja i testna kapija

1. PM `scope=COMPANY`: da li je pregled finansija svih projekata dozvoljen? D-043 ne odgovara na to.
2. `WORKDAY`: smije li PM vidjeti pojedinačni iznos, zbir po projektu ili nijedan iznos, s obzirom na spec 07 §1.8.29?
3. Za svaku M06 finansijsku/pisanu rutu enumerisati PM na dodijeljenom i nedodijeljenom projektu, OWNER/ADMIN/ACCOUNTANT prema stvarnom permissionu, drugu firmu i neprijavljeni zahtjev; potvrditi HTTP/error code i bez nuspojave odbijanja.
4. Dodati jedinstveni M06 integration test koji enumeriše sve finansijske/write rute; pokriti budžet POST i reverse troška, te pozitivne scope kontrole ručnog troška, taskova i dodjela.

Ovaj dizajn nije odobrenje izmjene API-ja, DB/RLS, UI-ja ili payroll ugovora. Implementacija ostaje iza **`KREĆEMO U KODIRANJE: 6`**.
