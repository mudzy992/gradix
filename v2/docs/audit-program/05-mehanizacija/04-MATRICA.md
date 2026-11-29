# M05 — Kvarovi: matrica dokaza

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 05](../../specs/05-mehanizacija.md), `ODLUKE.md` (D-040).

`NOT_IMPLEMENTED` znači da nema testa koji dokazuje cijeli navedeni kriterij. Pojedinačni pozitivni ankeri su navedeni kao djelimični; nijedan test nije pokrenut.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M05-001 | DOZVOLA | `machines.fault.revise → APPROVED` iznad praga | MECHANIC | `WAITING_APPROVAL`; procjena > prag firme | Odbiti bez promjene statusa, zahtjeva, revisiona i naloga | `NEEDS_APPROVAL` (`FORBIDDEN`) | API+DB | - | NOT_IMPLEMENTED |
| M05-002 | DOZVOLA | `machines.fault.revise → APPROVED` iznad praga | PROJECT_MANAGER | `WAITING_APPROVAL`; procjena > prag firme | Odbiti bez promjene statusa, zahtjeva, revisiona i naloga | `NEEDS_APPROVAL` (`FORBIDDEN`) | API+DB | - | NOT_IMPLEMENTED |
| M05-003 | DOZVOLA | OWNER/ADMIN odobrava kroz `machines.fault.approve` | OWNER, ADMIN | `WAITING_APPROVAL`; zahtjev `OPEN` | Zahtjev i kvar postaju `APPROVED`; nastaje tačno jedan nalog | - | API+DB | `phase4.integration.test.ts`: it("§5.9 prag po firmi i APPROVED otvara servisni nalog jednom") — djelimično | NOT_IMPLEMENTED |
| M05-004 | UNOS | `revise` sa `payload.status: APPROVED` | OWNER, ADMIN, PROJECT_MANAGER, MECHANIC | Iznad praga; zahtjev nije odobren | Odbiti prije statusnog i revision upisa | `NEEDS_APPROVAL` (`FORBIDDEN`) | API+DB | - | NOT_IMPLEMENTED |
| M05-005 | PRELAZ | `WAITING_APPROVAL → APPROVED` | PROJECT_MANAGER, MECHANIC, OWNER, ADMIN; DB principal | Zahtjev je `OPEN` ili nedostaje | Samo OWNER/ADMIN approve zatvara zahtjev i mijenja kvar; DB odbija direct DML | `NEEDS_APPROVAL` / DB guard | API+DB | `machine-fault.integration.test.ts`: postojeći test pokriva `IN_PROGRESS`, ne direktni `APPROVED` | NOT_IMPLEMENTED |
| M05-006 | VEZA | Neodobren kvar → servisni nalog preko M9 | MECHANIC, PROJECT_MANAGER, OWNER, ADMIN | Kvar `OPEN` ili `WAITING_APPROVAL`; `origin: FAULT` | Odbiti nalog; veza ne zaobilazi approve tok | `FAULT_NOT_APPROVED` (predloženi) | API+DB | `f8-service-orders.integration.test.ts:610-648`: it("kvar unutar garancije nosi warranty_claim i trošak je 0,00") trenutno prolazi za `OPEN` kvar | NOT_IMPLEMENTED |
| M05-007 | VEZA | Odobren kvar → servisni nalog preko M9 | OWNER, ADMIN kroz approve; `service.manage` | Kvar `APPROVED`; zahtjev `APPROVED` | Tačno jedan nalog vezan za isti kvar; retry ne pravi duplikat | - | API+DB | `phase4.integration.test.ts`: it("§5.9 prag po firmi i APPROVED otvara servisni nalog jednom") — ne dokazuje da je to jedini put | NOT_IMPLEMENTED |
| M05-008 | DOZVOLA | Odbijanje neovlaštene ili tuđe revizije/odobrenja | SITE_SUPERVISOR, ACCOUNTANT, MACHINE_OPERATOR, WORKER, DRIVER; druga firma; neprijavljen | Bez odgovarajuće capability/sesije ili resurs nije u tenant/opsegu | Odbiti; bez promjene statusa, zahtjeva ili servisnog naloga | `FORBIDDEN` / `NOT_FOUND` / `401` | API+DB | - | NOT_IMPLEMENTED |
