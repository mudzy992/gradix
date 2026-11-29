# M06 — Matrica dokaza (finansijski scope)

**Snimak:** 2026-11-27 · **Status:** statički pregled; nijedan test nije pokrenut. Ref: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [03-PLAN.md](03-PLAN.md).

`COVERED` znači da odgovarajući testni blok postoji, ne da je izvršen/prošao. `NOT_IMPLEMENTED` znači da nije pronađen test za taj scenarij.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M06-001 | DOZVOLA | Pregled troškova liste | ACCOUNTANT | Firma u sesiji | Troškovi se mogu pročitati | - | API+DB | v2/apps/web/src/server/project-cost.integration.test.ts: it("ACCOUNTANT vidi troškove, ali ne smije knjižiti ručni trošak") | COVERED |
| M06-002 | DOZVOLA | Osnovna provjera PROJECTS scopea na projektu, ne finansijska ruta | WORKER | Dodijeljeni i nedodijeljeni projekat iste firme | Dodijeljeni prolazi; tuđi dobija 403 | FORBIDDEN | API+DB | v2/apps/web/src/server/projects.integration.test.ts: it("opseg PROJECTS vidi samo dodijeljeni projekat; tuđi u istoj firmi je 403") | COVERED |
| M06-003 | DOZVOLA | GET /projects/:id/costs | PROJECT_MANAGER | PROJECTS scope; tuđi projekat iste firme u URL-u | Odbiti bez finansijskog payloada | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-004 | DOZVOLA | GET /projects/:id/budget | PROJECT_MANAGER | PROJECTS scope; tuđi projekat iste firme u URL-u | Odbiti bez budžetskog payloada | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-005 | DOZVOLA | GET /projects/:id/boq | PROJECT_MANAGER | PROJECTS scope; tuđi projekat iste firme u URL-u | Odbiti bez predmjera i iznosa | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-006 | DOZVOLA | GET /projects/:id/profitability | PROJECT_MANAGER | PROJECTS scope; tuđi projekat iste firme u URL-u | Odbiti bez marže, EAC i iznosa | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M06-007 | DOZVOLA | Vidljivost WORKDAY iznosa u ledgeru i agregatima | PROJECT_MANAGER | WORKDAY trošak postoji; pravilo vlasnika otvoreno | Očekivani prikaz odrediti prije implementacije | - | API+DB | - | NOT_IMPLEMENTED |
| M06-008 | UNOS | Ručno knjiženje troška | ACCOUNTANT | Uloga nema projects.costs.book | Odbiti upis | FORBIDDEN | API+DB | v2/apps/web/src/server/project-cost.integration.test.ts: it("ACCOUNTANT vidi troškove, ali ne smije knjižiti ručni trošak") | COVERED |
| M06-009 | DOZVOLA | Finansijski tenant RLS; cross-tenant read | PROJECT_MANAGER; druga firma; anoniman | F5 migracija: FORCE RLS po app.company_id, bez project predicate; runtime nije provjeren | Drugi tenant blokiran; isti tenant traži zaseban scope check | - | API+DB | - | NOT_IMPLEMENTED |
| M06-010 | DOZVOLA | PM COMPANY scope finansijskog pregleda | PROJECT_MANAGER | D-041 ne odlučuje COMPANY pravilo | Vlasnik odlučuje prije testa i implementacije | - | API+DB | - | NOT_IMPLEMENTED |
| M06-011 | UNOS | Ručni trošak van dodijeljenih projekata | PROJECT_MANAGER | PROJECTS scope; ciljni projekat nije dodijeljen | Odbiti prije upisa | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |

## Klasifikacija

- **Potvrđeno statički:** GET rutama je potrebna `projects.costs.view`; PM je u toj role dozvoli. Ručni trošak ima zasebnu scope provjeru.
- **Privremeni nalaz:** pregledani finansijski read servisi ne primaju sesijski scope; guard provjerava role, a F5 RLS politika samo firmu. Statički kod zato ne pokazuje kontrolu PROJECTS dodjele na ovim rutama; primijenjenu DB konfiguraciju i ponašanje treba potvrditi runtime testom.
- **Otvoreno:** PM `COMPANY` scope i WORKDAY iznosi (pojedinačno i agregatno).

Testovi iznad koji su označeni COVERED nisu pokrenuti. Nema izvršenih testova, builda, DB/RLS probe ili deploya.
