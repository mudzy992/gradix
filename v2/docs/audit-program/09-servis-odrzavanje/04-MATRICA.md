# M09 — Matrica dokaza

**Snimak:** 2026-11-27 · `COVERED` znači da tačan anker postoji, ne da je pokrenut ili prošao. `NO_ERROR` označava valjan unos nultog stvarnog troška.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M09-001 | UNOS | POST naloga, nevažeći/negativni `plannedCostAmount` | MECHANIC | Tekst se ne može parsirati ili je < 0 | Odbiti prije reda i zahtjeva za odobrenje | PLANNED_COST_INVALID | API+DB | - | NOT_IMPLEMENTED |
| M09-002 | UNOS | PATCH procjene uz OPEN zahtjev | MECHANIC | Iznos naloga se mijenja poslije slanja zahtjeva | Otvoriti zahtjev za aktuelni iznos; stara odluka ne otključava start | SERVICE_APPROVAL_REQUIRED | API+DB | - | NOT_IMPLEMENTED |
| M09-003 | UNOS | Završi nalog, stvarni total = 0 | MECHANIC | `amount_cents` procjene > 0; rad/dijelovi/vanjski = 0 | Uspjeh; M6 bilježi stvarnih 0, ne procjenu | NO_ERROR | API+DB | - | NOT_IMPLEMENTED |
| M09-004 | PRELAZ | Kreiranje servisnog naloga → `PLANNED` | MECHANIC | Važeća mašina i podaci; procjena ispod praga | Jedan PLANNED nalog; nema approval zahtjeva | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("statusi: DONE → IN_PROGRESS je 409, WAITING_PARTS ↔ IN_PROGRESS prolazi") | COVERED |
| M09-005 | PRELAZ | `PLANNED` → početak rada | MECHANIC | Procjena iznad praga; zahtjev OPEN | Start blokiran dok zahtjev nije odobren | SERVICE_APPROVAL_REQUIRED | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("predračun iznad praga traži odobrenje i blokira početak; bez role je 403") | COVERED |
| M09-006 | PRELAZ | Approval OPEN → `APPROVED` | OWNER | Zahtjev OPEN za nalog | Odluka se zabilježi; status/planska kapija se ažurira | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("predračun iznad praga traži odobrenje i blokira početak; bez role je 403") | COVERED |
| M09-007 | PRELAZ | `APPROVED` → `IN_PROGRESS` | MECHANIC | Iznos i ponuda odgovaraju odobrenom zahtjevu | Dozvoliti početak nakon odobrenja | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("vanjski servis iznad praga bez ponude ne počinje (EXTERNAL_QUOTE_REQUIRED)") | COVERED |
| M09-008 | PRELAZ | `IN_PROGRESS` → `WAITING_PARTS` → `IN_PROGRESS` → `DONE` | MECHANIC | Dijelovi stignu; završni iznos se izračuna | Evidentirati događaje; jedan završni ledger zapis | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("statusi: DONE → IN_PROGRESS je 409, WAITING_PARTS ↔ IN_PROGRESS prolazi") | COVERED |
| M09-009 | PRELAZ | `DONE` → `IN_PROGRESS` | MECHANIC | Ponovni start završenog naloga | Odbiti bez promjene reda ili novog troška | SERVICE_ALREADY_DONE | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("statusi: DONE → IN_PROGRESS je 409, WAITING_PARTS ↔ IN_PROGRESS prolazi") | COVERED |
| M09-010 | PRELAZ | Odbijanje OPEN approval zahtjeva → `CANCELLED` | OWNER | Razlog je validan; nalog nije DONE | Zatvoriti zahtjev i nalog uz audit | - | API+DB | - | NOT_IMPLEMENTED |
| M09-011 | DOZVOLA | `service.view` nalog/lista i detalj | OWNER | Ista firma; COMPANY scope | Dozvoliti čitanje po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-012 | DOZVOLA | `service.view` nalog/lista i detalj | ADMIN | Ista firma; COMPANY scope | Dozvoliti čitanje po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-013 | DOZVOLA | `service.view` nalog/lista i detalj | PROJECT_MANAGER | Ista firma; dodijeljeni projekti | Dozvoliti samo dozvoljeni opseg | - | API+DB | - | NOT_IMPLEMENTED |
| M09-014 | DOZVOLA | `service.view` nalog/lista i detalj | SITE_SUPERVISOR | Ista firma; dozvoljeni projekti | Dozvoliti čitanje po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-015 | DOZVOLA | `service.view` nalog/lista i detalj | MECHANIC | Ista firma; COMPANY/SELF scope | Dozvoliti čitanje po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-016 | DOZVOLA | `service.view` nalog/lista i detalj | ACCOUNTANT | Ista firma | §3 ne navodi rolu; ne vraćati iznose dok owner ne potvrdi pristup | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M09-017 | DOZVOLA | `service.view` nalog/lista i detalj | MACHINE_OPERATOR | Ista firma | Ne dozvoliti service.view po §3; maintenance ruta ima zaseban equipment.view red | FORBIDDEN | API | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("MACHINE_OPERATOR ne vidi servisne naloge (403 na listi)") | COVERED |
| M09-018 | DOZVOLA | `service.view` nalog/lista i detalj | DRIVER | Ista firma | Odbiti čitanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-019 | DOZVOLA | `service.view` nalog/lista i detalj | WORKER | Ista firma | Odbiti čitanje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-020 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | OWNER | Ista firma; važeći nalog | Dozvoliti manage po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-021 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | ADMIN | Ista firma; važeći nalog | Dozvoliti manage po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-022 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | PROJECT_MANAGER | Ista firma | §3 ne navodi rolu; deny dok owner ne potvrdi dodatni write | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M09-023 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | SITE_SUPERVISOR | Ista firma | Odbiti upravljanje nalogom | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-024 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | MECHANIC | Ista firma; nalog u važećem stanju | Dozvoliti manage po §3; bez approve prava | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("statusi: DONE → IN_PROGRESS je 409, WAITING_PARTS ↔ IN_PROGRESS prolazi") | COVERED |
| M09-025 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | ACCOUNTANT | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-026 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | MACHINE_OPERATOR | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-027 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | DRIVER | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-028 | DOZVOLA | `service.manage` create/PATCH/start/finish/parts | WORKER | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-029 | DOZVOLA | `stock.view` artikli, kretnje i jedinična cijena | OWNER | Ista firma | Dozvoliti pregled po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-030 | DOZVOLA | `stock.view` artikli, kretnje i jedinična cijena | ADMIN | Ista firma | Dozvoliti pregled po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-031 | DOZVOLA | `stock.view` artikli, kretnje i jedinična cijena | PROJECT_MANAGER | Ista firma; dozvoljeni projekti | Dozvoliti pregled po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-032 | DOZVOLA | `stock.view` artikli, kretnje i jedinična cijena | SITE_SUPERVISOR | Ista firma | Dozvoliti pregled po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-033 | DOZVOLA | `stock.view` artikli, kretnje i jedinična cijena | MECHANIC | Ista firma | Dozvoliti pregled po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-034 | DOZVOLA | `stock.view` artikli, kretnje i jedinična cijena | ACCOUNTANT | Ista firma | §3 ne navodi rolu; ne vraćati cijenu dok owner ne potvrdi pristup | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M09-035 | DOZVOLA | `stock.view` artikli i kretnje | MACHINE_OPERATOR | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-036 | DOZVOLA | `stock.view` artikli i kretnje | DRIVER | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-037 | DOZVOLA | `stock.view` artikli i kretnje | WORKER | Ista firma | Odbiti pregled | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-038 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | OWNER | Ista firma | Dozvoliti manage po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-039 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | ADMIN | Ista firma | Dozvoliti manage po §3 | - | API+DB | - | NOT_IMPLEMENTED |
| M09-040 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | PROJECT_MANAGER | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-041 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | SITE_SUPERVISOR | Ista firma | §3 ne navodi rolu; deny dok owner ne potvrdi dodatni write | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M09-042 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | MECHANIC | Ista firma | Dozvoliti manage po §3 | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("utrošak dijela skida zalihu kretnjom; stanje je SUM; dupli source ne skida dvaput") | COVERED |
| M09-043 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | ACCOUNTANT | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-044 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | MACHINE_OPERATOR | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-045 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | DRIVER | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-046 | DOZVOLA | `stock.manage` artikli, kretnje, nivoi i popis | WORKER | Ista firma | Odbiti upis | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-047 | DOZVOLA | `service.approve` zahtjev za servisni nalog | OWNER | Ista firma; OPEN zahtjev | Dozvoliti odluku uz audit | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("predračun iznad praga traži odobrenje i blokira početak; bez role je 403") | COVERED |
| M09-048 | DOZVOLA | `service.approve` zahtjev za servisni nalog | ADMIN | Ista firma; OPEN zahtjev | Dozvoliti odluku uz audit | - | API+DB | - | NOT_IMPLEMENTED |
| M09-049 | DOZVOLA | `service.approve` zahtjev za servisni nalog | PROJECT_MANAGER | Ista firma; OPEN zahtjev | Odbiti odobrenje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-050 | DOZVOLA | `service.approve` zahtjev za servisni nalog | SITE_SUPERVISOR | Ista firma; OPEN zahtjev | Odbiti odobrenje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-051 | DOZVOLA | `service.approve` zahtjev za servisni nalog | MECHANIC | Ista firma; OPEN zahtjev | Odbiti samoodobravanje | FORBIDDEN | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("predračun iznad praga traži odobrenje i blokira početak; bez role je 403") | COVERED |
| M09-052 | DOZVOLA | `service.approve` zahtjev za servisni nalog | ACCOUNTANT | Ista firma; OPEN zahtjev | Odbiti odobrenje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-053 | DOZVOLA | `service.approve` zahtjev za servisni nalog | MACHINE_OPERATOR | Ista firma; OPEN zahtjev | Odbiti odobrenje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-054 | DOZVOLA | `service.approve` zahtjev za servisni nalog | DRIVER | Ista firma; OPEN zahtjev | Odbiti odobrenje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-055 | DOZVOLA | `service.approve` zahtjev za servisni nalog | WORKER | Ista firma; OPEN zahtjev | Odbiti odobrenje | FORBIDDEN | API | - | NOT_IMPLEMENTED |
| M09-056 | DOZVOLA | GET održavanje/pouzdanost po `equipment.view` | MACHINE_OPERATOR | Ista firma; mašina u opsegu | §3 dopušta equipment.view; ruta trenutno traži service.view | - | API+DB | - | NOT_IMPLEMENTED |
| M09-057 | DOZVOLA | Lista naloga, artikala i planova firme A | OWNER; druga firma | Sesija je firme B | Ne vratiti redove, iznose ni ID-jeve firme A | NOT_FOUND | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("firma B ne vidi naloge, zalihe ni planove firme A") | COVERED |
| M09-058 | DOZVOLA | M09 GET/POST/PATCH bez sesije | neprijavljen | Nema valjanog session cookie-ja | Odbiti prije servisa i DB side-effecta | UNAUTHENTICATED | API | - | NOT_IMPLEMENTED |
| M09-059 | DOZVOLA | PROJECTS scope za listu/detalj/izmjenu naloga | PROJECT_MANAGER | Projekat nije dodijeljen sesiji | Odbiti bez naloga, troška ili metapodataka | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M09-060 | VEZA | M09 → M06 `SERVICE_ORDER` knjiženje | MECHANIC | Završetak sa projektom ili bez njega | Jedan ledger red: projekat ili samo mašina, nikad oboje | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("trošak sa projektom ide na projekat; bez projekta SAMO na mašinu — nikad oboje") | COVERED |
| M09-061 | VEZA | M09 → M05 odobreni fault otvara nalog | OWNER | Fault prelazi u APPROVED; ponovni prelaz | Tačno jedan vezani PLANNED nalog; M05-F002 ostaje M05 granica | - | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("APPROVED kvar otvara tačno jedan nalog; drugi APPROVED ne pravi duplikat") | COVERED |
| M09-062 | VEZA | M09 → M11 OUT kretnja za dio | MECHANIC | Isti `actionId`/izvor se ponovi | Jedan OUT i jedan part; stanje je SUM kretnji | STOCK_ALREADY_POSTED | API+DB | v2/apps/web/src/server/f8-service-orders.integration.test.ts: it("utrošak dijela skida zalihu kretnjom; stanje je SUM; dupli source ne skida dvaput") | COVERED |
| M09-063 | VEZA | M09 → M05 mjesečna `SERVICE` komponenta | OWNER | Knjiženi POSTED servisni trošak za mašinu/mjesec | Stvarni zbir osvježi komponentu; nula ne prepisuje procjenu | - | API+DB | - | NOT_IMPLEMENTED |
| M09-064 | PRELAZ | Prag plana HOURS naspram KM | MECHANIC | Očitanje jedne jedinice je veće od radnih sati druge | Evaluacija i worker koriste jedinicu plana/mašine | MAINTENANCE_OVERDUE | API+DB | - | NOT_IMPLEMENTED |
| M09-065 | PRELAZ | Završetak preventivnog naloga → novi rok | MECHANIC | Nalog DONE; stvarno brojilo/datum se promijenio | Pomjeriti `last_done_*`/`next_due_*` jednom iz stvarne vrijednosti | - | API+DB | - | NOT_IMPLEMENTED |
| M09-066 | PRELAZ | Pouzdanost/satnica preko lokalne ponoći | MECHANIC | UTC datum i datum firme su različiti | Filter i satnica koriste poslovni datum firme | - | API+DB | - | NOT_IMPLEMENTED |
| M09-067 | VEZA | M09 → M12 servisna kartica i odredišni filter | OWNER | Nalog PLANNED bez approvala; metarski plan OVERDUE | Kartica broji stvarni OPEN approval/prag i otvara isti filter | - | UI+API | - | NOT_IMPLEMENTED |
| M09-068 | VEZA | M09 → M12: plan održavanja → `reminders.scan` | MECHANIC | Aktivni plan DUE_SOON/OVERDUE; isti ciklus i prag u ponovljenom skenu | Jedan nalog po `maintenance_plan+planned_for`; ponovni sken ne duplira poruku istog statusa; `href` vodi na nalog ili mašinu | - | API+DB | - | NOT_IMPLEMENTED |

## Ograničenja dokaza

Testovi označeni `COVERED` nijesu pokrenuti i ne potvrđuju prolaz. M09-001–003, role matrix, M6 nula, M5/M11 handoff proširenja i preventivni actuals/datum ostaju bez ciljanog testa.
