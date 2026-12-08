# M06 — dokaz PostgreSQL integracionih testova

## Status i siguran način rada

- M06-F001 ima CI dokaz u run `47679334406`; vlasnik javlja da je vizuelni pregled na Coolifyju prošao. Čeka vlasnikovu potvrdu zatvaranja.
- M06-F002 ostaje PRIVREMENI S2 do vlasnikove potvrde. Baseline sa seed komentarom B vratio je `comments: []`; nakon ispravke ciljani fajl prolazi 7/7.
- Vlasnik navodi staging deploy `8fcbaa9` i uspješan seed; pilot nije u upotrebi. Deploy nije nezavisno provjeren; širi RLS runtime nije provjeren.
- Matrica ima 30 DB-zavisnih `COVERED` redova (31 DB test-referencu) iz devet integracionih fajlova.
- Testovi prave i brišu privremene baze. Koristiti samo lokalni, odbacivi PostgreSQL 16 i lokalne URL-ove; `DATABASE_ADMIN_URL` mora dozvoliti CREATE/DROP DATABASE. Nikad ne koristiti produkciju i ne mijenjati `.env`.
- `REQUIRE_DB_TESTS=1` čini svaki preskočeni integracioni test greškom. Ne bilježiti prolaz ako je exit code različit od nule ili je `skipped > 0`.

## Komande za vlasnika

Ako je Docker dostupan, pokrenuti bazu:

```sh
cd /home/user/gradix/v2
./infra/scripts/dev-up.sh
```

`dev-up.sh` ne izvozi varijable nazad u terminal koji ga je pozvao. Njegov `AUTH_SECRET` služi samo procesima unutar skripte, a podrazumijevani `SEED_PASSWORD` nije exportan. U novom shellu postaviti samostalno URL-ove, lozinku lokalne DB role i tajnu za razvoj:

```sh
cd /home/user/gradix/v2/apps/web
export DATABASE_ADMIN_URL='postgresql://postgres:postgres@127.0.0.1:5432/gradix'
psql "$DATABASE_ADMIN_URL" -v ON_ERROR_STOP=1 -c "ALTER ROLE gradix_app PASSWORD 'gradix_app';"
export DATABASE_URL='postgresql://gradix_app:gradix_app@127.0.0.1:5432/gradix?schema=public'
export AUTH_SECRET='lokalni-razvoj-secret-min-32-znaka-123456'
psql "$DATABASE_ADMIN_URL" -Atc 'SHOW server_version;'
```

Ovo su samo lokalne razvojne vrijednosti — ne koristiti na produkciji i ne upisivati u `.env`. Na Windows PowerShellu, ako `psql` nije u `PATH`, pozvati `& "$env:ProgramFiles\PostgreSQL\16\bin\psql.exe"` uz iste argumente (prilagoditi instalacijsku putanju/verziju).

Iz istog `v2/apps/web/` shell-a pokrenuti svaku naredbu. `it()` je broj očekivanih testova tog fajla; runner treba prijaviti toliko `passed`, nula `failed` i nula `skipped`:

| Integracioni fajl | Očekivani `it()` | Komanda |
|---|---:|---|
| `project-cost.integration.test.ts` | 6 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/project-cost.integration.test.ts` |
| `projects.integration.test.ts` | 20 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/projects.integration.test.ts` |
| `task-scope.integration.test.ts` | 6 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/task-scope.integration.test.ts` |
| `project-close-storno.integration.test.ts` | 5 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/project-close-storno.integration.test.ts` |
| `payroll-period.integration.test.ts` | 24 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/payroll-period.integration.test.ts` |
| `f10-subcontract-manual.integration.test.ts` | 2 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/f10-subcontract-manual.integration.test.ts` |
| `f8-service-orders.integration.test.ts` | 15 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/f8-service-orders.integration.test.ts` |
| `f9-sync.integration.test.ts` | 23 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/f9-sync.integration.test.ts` |
| `m06-project-scope.integration.test.ts` | 7 | `REQUIRE_DB_TESTS=1 node scripts/run-tests.mjs src/server/m06-project-scope.integration.test.ts` |

- Baseline M06-F002 run prije ispravke: `6 passed, 1 failed, 0 skipped (7 executed; 7 total in 1 integration suites)`. Uz seed komentar `Testni komentar projekta B`, GET je vratio HTTP 200 i `{"success":true,"data":{"comments":[]}}`; sadržaj nije vraćen.
- Nakon ispravke: `7 passed, 0 failed, 0 skipped (7 executed; 7 total in 1 integration suites)`. Isti GET vraća HTTP 404 i kod `NOT_FOUND`.
- Fajl ima **šest DB `it()` testova plus jedan ne-DB test registra ruta**: `enumeriše sve M06 finansijske i pisane rute iz ROUTES sa očekivanom politikom`.
- Za svih devet komandi zajedno očekuje se 108 `it()` prolaza (107 DB-zavisnih); u ovoj provjeri je pokrenut samo M06 fajl, ostalih osam komandi nisu izvršene.

## M06 DB scenariji: S0 crveno naspram očekivanog S2 zelenog

Crveni ishodi za ranije S0 scenarije su predikcije po kodu S0, ne izvršeni DB rezultati. M06-F002 baseline crveno i rezultat nakon ispravke iznad su stvarni PostgreSQL 16 izlazi.

| Tačan `it()` naslov | S0 — očekivano crveno / kontrola | S2 — očekivano zeleno |
|---|---|---|
| `PM PROJECTS: finansije samo u opsegu; B vraća FORBIDDEN` | RED: lista/agregat ili finansijski GET za B otkrije B umjesto da filtrira/vrati 403. | GET ledger, budžet, BOQ, aneksi i profitabilnost za B daju 403; A ostaje dostupan, lista samo A. |
| `projektna lista, sažeci i CSV koriste samo dodijeljene projekte; COMPANY i računovodstvo ostaju nepromijenjeni` | RED: sažetak/CSV PM-a uključuje nedodijeljeni B. | PM vidi A, ne B; OWNER/ADMIN/ACCOUNTANT zadržavaju firmni A+B prikaz. |
| `opseg PROJECTS obuhvata detalj, faze, dodjele, zadatke i komentare; upravljačke rute čuvaju RBAC` | RED: S0 faze B se vraćaju umjesto 403. | Scope se primjenjuje; strani tenant 404; postojeći role gateovi ostaju. |
| `PROJECTS van opsega: budžet POST i storno odbijeni bez nuspojava` | RED: budget POST ili storno na B se ne odbije po scopeu. | B vraća 403 i nema nuspojava; dozvoljeni budget A, OWNER/ADMIN B i reverse A rade. |
| `PM PROJECTS: trošak, zadaci i komentari u opsegu; odbijanja bez nuspojava` | RED: strani manual-cost projekat može vratiti 403 umjesto očekivanog 404. | Manual-cost B je 403 bez nuspojava; strana firma 404; in-scope A task/status/comment prolaze, B se odbija bez upisa. |
| `dodjela van scopea se odbija bez reda, a dodjela na aktivnom projektu prolazi` | KONTROLA: crveno se ne očekuje; postojeća scope zaštita dodjele je već bila prisutna. | B se odbija bez reda/audita/notifikacije, A dodjela prolazi. |

## Matrica 06 — eksplicitno mapiranje traženih redova na asserte

| Redovi | Tačan `it()` iz `m06-project-scope.integration.test.ts` | Šta testira za ove redove |
|---|---|---|
| M06-003–006 | `PM PROJECTS: finansije samo u opsegu; B vraća FORBIDDEN` | Pojedinačno traži B za troškove, budžet, BOQ i profitabilnost; svaki vraća 403. |
| M06-011/012/015, 058/059, 065/066 | `PM PROJECTS: trošak, zadaci i komentari u opsegu; odbijanja bez nuspojava` | Manual B=403, A=200/OK, druga firma=404; PATCH task B=404/A=200; komentar B=404/A=200; broji redove i provjerava da odbijanja nemaju nuspojave. |
| M06-017/019/024 | `PROJECTS van opsega: budžet POST i storno odbijeni bez nuspojava` | PM budget A=200/revision 2, OWNER/ADMIN budget B=200; PM reverse A=200/OK. |
| M06-018 | Isti integration `it()` **i** `odbija novu reviziju budžeta van opsega prije zaključavanja ili INSERT-a` iz `m06-project-scope.write.test.ts` | PM budget B=403; nema budžetskog upisa, audita ni notifikacije. |
| M06-025 | Isti integration `it()` **i** `odbija storno reda drugog projekta prije lock-a, novog reda, UPDATE-a ili audita` iz `m06-project-scope.write.test.ts` | Reverse B=403; original/ledger/audit/notifikacije ostaju nepromijenjeni. |
| M06-084 | Isti naslov gore **i** `retry izvora nakon storna ne vraća poništeni trošak u knjigu` iz `project-close-storno.integration.test.ts` | Prvi test potvrđuje dozvoljeni PM API reverse (prošao u M06 DB runu); drugi potvrđuje REVERSED original, jedan POSTED zamjenski red i da retry ne duplira aktivni trošak (nije pokrenut u ovoj provjeri). |

Svi redovi iz tražene grupe imaju odgovarajuću `it()` provjeru i ostaju `COVERED`; status znači „test postoji”, ne DB runtime prolaz. Nije vraćen nijedan od ovih redova u `NOT_IMPLEMENTED`. Zaokruživanje i detalji su u `04-MATRICA.md`.
