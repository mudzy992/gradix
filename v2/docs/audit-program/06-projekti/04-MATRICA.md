# M06 — Matrica dokaza (finansijski i pisani scope)

**Snimak:** 2026-11-27 · **Status:** statički pregled; nijedan test nije pokrenut. Ref: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [03-PLAN.md](03-PLAN.md).

`COVERED` znači da postoji test za navedeni scenarij; ne znači da je izvršen/prošao. `NOT_IMPLEMENTED` znači da odgovarajući test nije pronađen. Sva nova scope-matrix očekivanja ostaju `NOT_IMPLEMENTED` dok test za taj scenario ne postoji.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M06-001 | DOZVOLA | GET /api/costs | ACCOUNTANT | Firma iz sesije | Lista čitljiva | - | API+DB | v2/apps/web/src/server/project-cost.integration.test.ts: it("ACCOUNTANT vidi troškove, ali ne smije knjižiti ručni trošak") | COVERED |
| M06-002 | DOZVOLA | Osnovni GET projekat, ne finansijska ruta | WORKER | PROJECTS; dodijeljeni/nedodijeljeni projekat iste firme | Dodijeljeni 200; tuđi 403 | FORBIDDEN | API+DB | v2/apps/web/src/server/projects.integration.test.ts: it("opseg PROJECTS vidi samo dodijeljeni projekat; tuđi u istoj firmi je 403") | COVERED |
| M06-003 | DOZVOLA | GET /projects/:id/costs | PROJECT_MANAGER | PROJECTS; ID nije u `ctx.projectIds`; read ruta ne šalje scope | API odbije bez finansijskog payloada | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-004 | DOZVOLA | GET /projects/:id/budget | PROJECT_MANAGER | PROJECTS; ID nije u `ctx.projectIds`; read ruta ne šalje scope | API odbije bez budžetskog payloada | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-005 | DOZVOLA | GET /projects/:id/boq | PROJECT_MANAGER | PROJECTS; ID nije u `ctx.projectIds`; read ruta ne šalje scope | API odbije bez predmjera/iznosa | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-006 | DOZVOLA | GET /projects/:id/profitability | PROJECT_MANAGER | PROJECTS; ID nije u `ctx.projectIds`; read ruta ne šalje scope | API odbije bez marže/EAC/iznosa | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-007 | DOZVOLA | WORKDAY iznos u ledgeru/agregatu | PROJECT_MANAGER | WORKDAY postoji; vlasnička odluka otvorena | Pravilo prvo odlučiti | - | API+DB | - | NOT_IMPLEMENTED |
| M06-008 | UNOS | POST /api/costs/manual | ACCOUNTANT | Nema `projects.costs.book` | Odbiti knjiženje | FORBIDDEN | API+DB | v2/apps/web/src/server/project-cost.integration.test.ts: it("ACCOUNTANT vidi troškove, ali ne smije knjižiti ručni trošak") | COVERED |
| M06-009 | DOZVOLA | Finansijski tenant RLS, read/write | PROJECT_MANAGER; druga firma | F5 `FORCE RLS` provjerava `app.company_id`, ne project scope; runtime nije provjeren | Drugu firmu odbiti; isti tenant i dalje traži API scope | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-010 | DOZVOLA | Finansijski read, `scope=COMPANY` | PROJECT_MANAGER | D-041 ne odlučuje COMPANY pravilo | Odluka prije testa/promjene | - | API+DB | - | NOT_IMPLEMENTED |
| M06-011 | UNOS | POST /api/costs/manual | PROJECT_MANAGER | PROJECTS; ciljni ID izvan `ctx.projectIds` | Servis/API odbija prije knjiženja | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-012 | DOZVOLA | POST /api/costs/manual | PROJECT_MANAGER | PROJECTS; ciljni ID u `ctx.projectIds` | Knjiženje prema dozvoli i validaciji | - | API+DB | - | NOT_IMPLEMENTED |
| M06-013 | DOZVOLA | POST /api/costs/manual | OWNER/ADMIN | Ista firma; projekat aktivan | Dozvoliti prema `projects.costs.book` | - | API+DB | - | NOT_IMPLEMENTED |
| M06-014 | DOZVOLA | POST /api/costs/manual | SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `projects.costs.book` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-015 | DOZVOLA | POST /api/costs/manual | PROJECT_MANAGER; druga firma | ID projekta pripada firmi izvan sesije | Bez pristupa / upisa | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-016 | DOZVOLA | POST /api/costs/manual | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-017 | DOZVOLA | POST /api/projects/:id/budget | PROJECT_MANAGER | PROJECTS; ID je u `ctx.projectIds` | Dozvoliti reviziju prema D-043 | - | API+DB | - | NOT_IMPLEMENTED |
| M06-018 | UNOS | POST /api/projects/:id/budget | PROJECT_MANAGER | PROJECTS; ruta šalje samo user/company/roles; `reviseBudget()` provjerava permission+firmu. RLS je tenant-only, bez project scopea | **API odbija prije upisa revizije**; DB/RLS ne daje PROJECTS zaštitu | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-019 | DOZVOLA | POST /api/projects/:id/budget | OWNER/ADMIN | Ista firma; `projects.budget.manage` | Dozvoliti novu reviziju | - | API+DB | - | NOT_IMPLEMENTED |
| M06-020 | DOZVOLA | POST /api/projects/:id/budget | ACCOUNTANT | Nema `projects.budget.manage` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-021 | DOZVOLA | POST /api/projects/:id/budget | SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `projects.budget.manage` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-022 | DOZVOLA | POST /api/projects/:id/budget | PROJECT_MANAGER; druga firma | ID projekta pripada firmi izvan sesije | Bez budžetskog payloada/revizije | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-023 | DOZVOLA | POST /api/projects/:id/budget | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-024 | DOZVOLA | POST /api/costs/:id/reverse | PROJECT_MANAGER | PROJECTS; ledger red na dodijeljenom projektu | Dozvoliti validno storno | - | API+DB | - | NOT_IMPLEMENTED |
| M06-025 | UNOS | POST /api/costs/:id/reverse | PROJECT_MANAGER | PROJECTS; red na nedodijeljenom projektu; ruta ne šalje scope | **API odbija prije storna**; RLS nema project scope | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-026 | DOZVOLA | POST /api/costs/:id/reverse | OWNER/ADMIN | Ista firma; `projects.costs.book` | Dozvoliti validno storno | - | API+DB | - | NOT_IMPLEMENTED |
| M06-027 | DOZVOLA | POST /api/costs/:id/reverse | ACCOUNTANT | Nema `projects.costs.book` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-028 | DOZVOLA | POST /api/costs/:id/reverse | SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `projects.costs.book` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-029 | DOZVOLA | POST /api/costs/:id/reverse | PROJECT_MANAGER; druga firma | Trošak ID pripada firmi izvan sesije | Bez storna | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-030 | DOZVOLA | POST /api/costs/:id/reverse | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-031 | DOZVOLA | `projects.manage` writes: POST /projects; PATCH /projects/:id; close/reopen; faze/dependencies/progress/source; BOQ; amendments; POST tasks; PATCH task sadržaj | PROJECT_MANAGER | PROJECTS; ciljni projekat dodijeljen | Odbiti jer PM nema `projects.manage` | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-032 | DOZVOLA | Iste `projects.manage` writes | PROJECT_MANAGER | PROJECTS; ciljni projekat nije dodijeljen | Odbiti po ulozi prije scopea | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-033 | DOZVOLA | Iste `projects.manage` writes | OWNER/ADMIN | Ista firma; stvarna dozvola | Dozvoliti uz validaciju/stanje rute | - | API+DB | - | NOT_IMPLEMENTED |
| M06-034 | DOZVOLA | Iste `projects.manage` writes | ACCOUNTANT | Nema `projects.manage` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-035 | DOZVOLA | Iste `projects.manage` writes | SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `projects.manage` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-036 | DOZVOLA | Iste `projects.manage` writes, putanja s ID-em | OWNER/ADMIN; druga firma | Projektni ID izvan firme u sesiji; create nema strani target ID | Bez izmjene tuđeg projekta | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-037 | DOZVOLA | Iste `projects.manage` writes | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-038 | DOZVOLA | POST /projects/:id/assignments; PATCH /assignments/:assignmentId | PROJECT_MANAGER | PROJECTS; dodijeljeni projekat | Dozvoliti prema `projects.assign`/ciljnoj dodjeli | - | API+DB | - | NOT_IMPLEMENTED |
| M06-039 | DOZVOLA | Iste assignment writes | PROJECT_MANAGER | PROJECTS; nedodijeljeni projekat | Odbiti; create vraća scope FORBIDDEN, change skriva cilj kao NOT_FOUND | FORBIDDEN/NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-040 | DOZVOLA | Iste assignment writes | OWNER/ADMIN | Ista firma; `projects.assign` | Dozvoliti validan cilj | - | API+DB | - | NOT_IMPLEMENTED |
| M06-041 | DOZVOLA | Iste assignment writes | ACCOUNTANT | Nema `projects.assign` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-042 | DOZVOLA | Iste assignment writes | SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `projects.assign` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-043 | DOZVOLA | Iste assignment writes | PROJECT_MANAGER; druga firma | Projektni ID izvan firme iz sesije | Bez dodjele/izmjene | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-044 | DOZVOLA | Iste assignment writes | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-045 | DOZVOLA | POST /projects/:id/override-requests | PROJECT_MANAGER | PROJECTS; dodijeljeni projekat/obaveza | Dozvoliti zahtjev; PM ne odobrava | - | API+DB | - | NOT_IMPLEMENTED |
| M06-046 | DOZVOLA | Isti POST zahtjeva za iznimku | PROJECT_MANAGER | PROJECTS; nedodijeljeni projekat | Odbiti prije zahtjeva | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-047 | DOZVOLA | POST /projects/:id/override-requests | OWNER/ADMIN | Ista firma; `projects.assign` | Dozvoliti validan zahtjev | - | API+DB | - | NOT_IMPLEMENTED |
| M06-048 | DOZVOLA | POST /projects/:id/override-requests | ACCOUNTANT | Nema `projects.assign` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-049 | DOZVOLA | POST /projects/:id/override-requests | SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `projects.assign` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-050 | DOZVOLA | POST /projects/:id/override-requests | PROJECT_MANAGER; druga firma | Projekat/obaveza izvan firme iz sesije | Bez zahtjeva | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-051 | DOZVOLA | POST /projects/:id/override-requests | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-052 | DOZVOLA | POST /override-requests/:requestId | PROJECT_MANAGER | Dodijeljen ili nedodijeljen projekat | Odbiti; PM ne odobrava iznimku | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-053 | DOZVOLA | POST /override-requests/:requestId | OWNER/ADMIN | Ista firma; zahtjev i projekat postoje | Dozvoliti prema `projects.override` i stanju | - | API+DB | - | NOT_IMPLEMENTED |
| M06-054 | DOZVOLA | POST /override-requests/:requestId | ACCOUNTANT | Nema `projects.override` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-055 | DOZVOLA | POST /override-requests/:requestId | SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `projects.override` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-056 | DOZVOLA | POST /override-requests/:requestId | OWNER/ADMIN; druga firma | ID zahtjeva nije u firmi iz sesije | Bez odobrenja | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-057 | DOZVOLA | POST /override-requests/:requestId | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-058 | DOZVOLA | PATCH /tasks/:id sa samo `status` | PROJECT_MANAGER | PROJECTS; zadatak na dodijeljenom projektu | Dozvoliti statusnu izmjenu | - | API+DB | - | NOT_IMPLEMENTED |
| M06-059 | DOZVOLA | Isti PATCH statusa | PROJECT_MANAGER | PROJECTS; zadatak izvan dodjele | Odbiti bez izmjene | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-060 | DOZVOLA | PATCH /tasks/:id sa samo `status` | SITE_SUPERVISOR | PROJECTS; dodijeljeni/nedodijeljeni projekat | Dodijeljeni prolazi; drugi se odbija | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-061 | DOZVOLA | Isti PATCH statusa | OWNER/ADMIN | Ista firma; `tasks.update_status` | Dozvoliti prema validaciji | - | API+DB | - | NOT_IMPLEMENTED |
| M06-062 | DOZVOLA | Isti PATCH statusa | ACCOUNTANT/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `tasks.update_status` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-063 | DOZVOLA | PATCH /tasks/:id sa statusom | PROJECT_MANAGER; druga firma | Task ID nije u firmi iz sesije | Bez izmjene | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-064 | DOZVOLA | PATCH /tasks/:id sa statusom | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-065 | DOZVOLA | POST /tasks/:id/comments | PROJECT_MANAGER | PROJECTS; zadatak na dodijeljenom projektu | Dozvoliti komentar | - | API+DB | - | NOT_IMPLEMENTED |
| M06-066 | DOZVOLA | Isti POST komentara | PROJECT_MANAGER | PROJECTS; zadatak izvan dodjele | Odbiti bez komentara | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-067 | DOZVOLA | POST /tasks/:id/comments | OWNER/ADMIN/ACCOUNTANT/SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | `projects.view`; zadatak u njihovom scopeu | Dozvoliti append-only komentar | - | API+DB | - | NOT_IMPLEMENTED |
| M06-068 | DOZVOLA | Isti POST komentara | Iste role iz `projects.view` | Zadatak izvan sesijskog scopea | Odbiti bez komentara | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-069 | DOZVOLA | POST /tasks/:id/comments | PROJECT_MANAGER; druga firma | Task ID nije u firmi iz sesije | Bez komentara | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-070 | DOZVOLA | POST /tasks/:id/comments | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-071 | DOZVOLA | POST /imports/apply `kind=projects` | PROJECT_MANAGER | Firmni import; nema ciljnog ID-a/projektne scope provjere; nema `workers.manage` | Odbiti po dozvoli | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-072 | DOZVOLA | Isti project import | OWNER/ADMIN | Firma iz sesije; `workers.manage` | Dozvoliti validne redove u toj firmi | - | API+DB | - | NOT_IMPLEMENTED |
| M06-073 | DOZVOLA | Isti project import | ACCOUNTANT/SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `workers.manage` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-074 | DOZVOLA | Isti project import | OWNER/ADMIN; druga firma | Uvoz se veže za firmu iz sesije, ne za firmu iz fajla | Ne mijenjati drugu firmu | - | API+DB | - | NOT_IMPLEMENTED |
| M06-075 | DOZVOLA | Isti project import | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-076 | DOZVOLA | POST /api/cost-categories | PROJECT_MANAGER | Firmni šifarnik; nema ciljnog projekta, scope nije primjenjiv | Dozvoliti prema `projects.costs.manage` | - | API+DB | - | NOT_IMPLEMENTED |
| M06-077 | DOZVOLA | Isti POST šifarnika | OWNER/ADMIN | Firma iz sesije; `projects.costs.manage` | Dozvoliti validnu konfiguraciju | - | API+DB | - | NOT_IMPLEMENTED |
| M06-078 | DOZVOLA | Isti POST šifarnika | ACCOUNTANT/SITE_SUPERVISOR/WORKER/DRIVER/MACHINE_OPERATOR/MECHANIC | Nemaju `projects.costs.manage` | Odbiti | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M06-079 | DOZVOLA | POST šifarnika, izmjena po ID-u | PROJECT_MANAGER; druga firma | ID kategorije nije u firmi iz sesije | Bez izmjene tuđe kategorije | NOT_FOUND | API+DB | - | NOT_IMPLEMENTED |
| M06-080 | DOZVOLA | POST /api/cost-categories | neprijavljen | Nema validne sesije | Odbiti | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M06-081 | PRELAZ | POST /projects/:id/close: ACTIVE → FINISHED | OWNER/ADMIN | Ista firma; checklist ispunjen; ima troškova | Zatvoriti uz snapshot i zadržati ledger | - | API+DB | - | NOT_IMPLEMENTED |
| M06-082 | PRELAZ | POST /projects/:id/reopen: FINISHED → ACTIVE | OWNER/ADMIN | Razlog ≥10 znakova; zatvoren projekat | Ponovo otvoriti, auditirati razlog i omogućiti korektivno storno | - | API+DB | v2/apps/web/src/server/project-close-storno.integration.test.ts: it("ponovno otvaranje traži razlog ≥10 znakova, upisuje audit i vraća storno") | COVERED |
| M06-083 | PRELAZ | POST /projects/:id/budget: revizija n → n+1 | OWNER/ADMIN | Aktivni projekat; nova revizija; prethodna ostaje neizmijenjena | Dodati append-only reviziju | - | API+DB | - | NOT_IMPLEMENTED |
| M06-084 | PRELAZ | POST /costs/:id/reverse: POSTED → REVERSED | PROJECT_MANAGER | Projekat otvoren; razlog validan; zamjenski red po potrebi | Original ostaje u tragu; novi red stvara se jednom | - | API+DB | - | NOT_IMPLEMENTED |
| M06-085 | PRELAZ | Storno na FINISHED projektu | PROJECT_MANAGER | Projekt zatvoren; original POSTED | Odbiti i ostaviti original netaknut | PROJECT_CLOSED | API+DB | v2/apps/web/src/server/project-close-storno.integration.test.ts: it("knjiženje na zatvoren projekat je odbijeno, storno vraća reversed=false") | COVERED |
| M06-086 | VEZA | M7 → M6: payroll `WORKDAY` u `cost_entries` | ACCOUNTANT | Ponovni obračun istog dana | Jedan ledger red po danu; retry ne duplira | - | API+DB | v2/apps/web/src/server/payroll-period.integration.test.ts: it("trošak rada: cost_entries nastaje jednom po danu, ponovni izračun ne duplira") | COVERED |
| M06-087 | VEZA | M5 → M6: trošak rada mašine u `cost_entries` | PROJECT_MANAGER | Mašinski log ima važeću stopu; projektna veza | Jedan knjiženi red po izvoru i projekat | - | API+DB | v2/apps/web/src/server/project-cost.integration.test.ts: it("sa stopom knjiži jednom (idempotentno po izvoru)") | COVERED |
| M06-088 | VEZA | M11 → M6: odobreni ručni trošak u `cost_entries` | OWNER/ADMIN | PM zahtjev iznad praga; odobrenje u istoj firmi | Tek odobrenje knjiži jednom; odbijeni zahtjev nema ledger red | - | API+DB | v2/apps/web/src/server/f10-subcontract-manual.integration.test.ts: it("dvostruki ručni trošak i prag 500 KM: iznad čeka vlasnika bez knjiženja") | COVERED |
| M06-089 | VEZA | M08 → M6: WON tender → projekat i BOQ | OWNER | Odobrena revizija i tender BOQ postoje | Vrijednost/valuta projekta iz zadnje odobrene revizije; BOQ kopira količinu i ponuđenu cijenu, bez izmišljenog troška | - | API+DB | - | NOT_IMPLEMENTED |
| M06-090 | VEZA | M09 → M6: završetak `SERVICE_ORDER` | MECHANIC | Nalog s projektom ili bez njega; završetak uspije | Jedan ledger red; s projektom veže isti `project_id`, bez projekta ostaje `project_id=NULL` uz mašinu | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts:456,501 | COVERED |
| M06-091 | VEZA | M10 → M6: dnevna BOQ količina | SITE_SUPERVISOR | `source=BOQ`, validna BOQ stavka, sync push | `quantity_executed` se uveća za poslanu količinu u istoj transakciji | - | API+DB | v2/apps/web/src/server/f9-sync.integration.test.ts:353 | COVERED |

## Klasifikacija i granice

- `M06-F001 | S0 privremena:` zaobilaženje PROJECTS opsega protivno D-041/D-043 obuhvata finansijsko čitanje, budžetski upis i storno.
- **Budžet OOS UNOS:** ciljano očekivanje je API `FORBIDDEN` prije revizije. F5 DB/RLS provjerava samo `company_id`; ne postoji PROJECTS sloj u bazi. Trenutni API/service zato ne daje očekivano odbijanje.
- Budžetski POST i storno su proširenje istog nalaza M06-F001 uz finansijske GET putanje, ne zasebni nalazi.
- `projects.manage` rute nemaju eksplicitni `ctx.projectIds` check, ali ih guard dopušta samo OWNER/ADMIN; PM redovi su `FORBIDDEN` po roli. To nije dokaz scope kontrole za budući PM grant.
- Ručni trošak, assignment/override i task/comment servisi primjenjuju scope u API/servisu; njihovi novi PM matrica scenariji i dalje su `NOT_IMPLEMENTED` dok odgovarajući test ne postoji. DB je tenant granica, ne zamjena za API scope.
- `/api/costs/manual/[id]/approve|reject` je M11; generički `/api/attachments/**` je zajednički M1. Uočene granice povezane su jednom linijom u `00-VEZE.md`; nisu dodatno auditirane ovdje.
- Testovi označeni `COVERED` nisu pokrenuti. Matrica nije test-izvještaj; nema izvršenih testova, builda, DB/RLS probe ili deploya.
