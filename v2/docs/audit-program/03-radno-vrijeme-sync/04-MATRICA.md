# M03 — Radno vrijeme, terenski unos i sync: matrica dokaza

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 03](../../specs/03-radno-vrijeme-sync.md).

`COVERED` znači samo da navedeni test blok postoji; ne znači da je pokrenut ili prošao. Nasumični uzorak bez zamjene: 5 od 12 COVERED ID-jeva; Python `random.Random(20261127).sample` nad M03-001…M03-012 dao je M03-001, M03-010, M03-005, M03-011, M03-003 (redoslijed izvlačenja). Nema izvršenih testova.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M03-001 | PRELAZ | TIMER start segmenta | WORKER | Nema aktivnog segmenta | Otvara jedan WORK segment i vraća dan | - | API+DB | v2/apps/web/src/server/phase3.integration.test.ts: it("timer start otvara segment i vraća stanje dana") | COVERED |
| M03-002 | PRELAZ | TIMER ponovni start sa localId | WORKER | Isti zahtjev poslan dvaput | Ne otvara drugi segment | - | API+DB | v2/apps/web/src/server/phase3.integration.test.ts: it("isti localId ne otvara drugi segment (mreža je poslala dvaput)") | COVERED |
| M03-003 | DOZVOLA | R3 review read scope | PROJECT_MANAGER, SITE_SUPERVISOR | Worker izvan assignment scopea | Read je ograničen na R3 | 403 | API+DB | v2/apps/web/src/server/workday-review.integration.test.ts: it("PM i šef vide samo radnike iz svog R3 opsega") | COVERED |
| M03-004 | PRELAZ | Workday confirm→week decide→lock | OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR | Dozvoljeni/zabranjeni statusni skokovi | Samo postojeći dozvoljeni prelazi | VALIDATION | API+DB | v2/apps/web/src/server/workday-approval.integration.test.ts: it("matrica prelaza: confirm → decide → lock; zabranjeni skokovi i uloge") | COVERED |
| M03-005 | PRELAZ | Confirm readiness: OPEN segment/conflict | SITE_SUPERVISOR | Dan ima OPEN segment ili conflict | Confirm se ne izvršava | VALIDATION | API+DB | v2/apps/web/src/server/workday-approval-gates.integration.test.ts: it("OPEN segment → VALIDATION; OPEN conflict → VALIDATION") | COVERED |
| M03-006 | VEZA | Bulk confirm → project cost | SITE_SUPERVISOR | Ponovljen klik nad potvrđenim danom | Jedan ledger source; nema duplikata | - | API+DB | v2/apps/web/src/server/workday-timer-cost.integration.test.ts: it("grupna potvrda šefa knjiži TAČNO JEDAN trošak rada, i ponovni klik ne dodaje drugi") | COVERED |
| M03-007 | PRELAZ | Conflict resolve konkurentni retry | OWNER | Dvije konekcije rješavaju isti sukob | Tačno jedan primjenjuje promjenu | CONFLICT | API+DB | v2/apps/web/src/server/workday-resolve.integration.test.ts: it("idempotentnost i paralelnost: dvije istovremene konekcije — tačno jedna primijeni") | COVERED |
| M03-008 | DOZVOLA | DB tenant guard na R4 tabelama | Druga firma / gradix_app | Cross-company INSERT | Baza odbija unos u tuđi tenant | RLS | DB | v2/packages/db/src/r4-workday.integration.test.ts: it("tenant RLS rejects cross-company INSERT on every directly writable R4 table") | COVERED |
| M03-009 | VEZA | WORK minute rounding helper | OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, ACCOUNTANT | Više zatvorenih WORK segmenata | Zaokružuje se svaki segment | - | API | v2/packages/domain/src/workdays.test.ts: it("zaokružuje se SVAKI segment: tri po 7,5 min = 45, a ne 23 ni 15") | COVERED |
| M03-010 | PRELAZ | Sedmični grid date range | OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, ACCOUNTANT | Sedmica oko ponedjeljka | Sedmica ide od ponedjeljka do nedjelje | - | UI | v2/apps/web/src/app/ured/radni-dani/sedmica/week-client.test.ts: it("sedmica ide od ponedjeljka do nedjelje") | COVERED |
| M03-011 | VEZA | Worker sync.purge conflict payload | Worker | Stariji resolved conflict payload | Čisti samo tijelo sukoba | - | DB | v2/apps/worker/src/sync-purge.integration.test.ts: it("čisti samo tijelo starog razriješenog sukoba") | COVERED |
| M03-012 | PRELAZ | Conflict detail nakon resolve | OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR | Sukob je razriješen | Ishod vidljiv; akcije ugašene | - | UI | v2/apps/web/src/app/ured/sukobi/[id]/conflict-detail-client.test.tsx: it("razriješen sukob: ko/kada/šta vidljivo, akcije ugašene, bez a11y nalaza") | COVERED |
| M03-013 | DOZVOLA | Kompletna role × scope matrica za M3 | OWNER, ADMIN, ACCOUNTANT, PROJECT_MANAGER, SITE_SUPERVISOR, WORKER, DRIVER, MACHINE_OPERATOR, MECHANIC; druga firma; neprijavljen | View, confirm, revise, decide, lock, resolve | Svaki pristup se provjerava server-side | 401/403 | API+DB | - | NOT_IMPLEMENTED |
| M03-014 | PRELAZ | Novi dan uz jučerašnji OPEN segment | WORKER | OPEN segment je na starom workdayu | Današnji start ne mijenja stari zapis | - | API+DB | - | NOT_IMPLEMENTED |
| M03-015 | UNOS | Live timer clock plausibility | WORKER | `at` izvan dozvoljenog opsega | Odbija prije upisa | VALIDATION | API+DB | - | NOT_IMPLEMENTED |
| M03-016 | UNOS | WorkDate/ISO input validation | SITE_SUPERVISOR | Nevažeći datum u bulk requestu | HTTP 400 prije SQL date cast-a | BAD_REQUEST | API | - | NOT_IMPLEMENTED |
| M03-017 | PRELAZ | Assignment warning za izabrani projekat | WORKER, SITE_SUPERVISOR | Dodjela A, ručno izabran projekat B | Warning na dan/segment i uredskom read-u | - | API+DB | - | NOT_IMPLEMENTED |
| M03-018 | PRELAZ | Week review stale/digest | OWNER, ADMIN, PROJECT_MANAGER | Source se mijenja između GET i POST | Bez decision/side effecta; traži novi pregled | REVIEW_STALE | API+DB | - | NOT_IMPLEMENTED |
| M03-019 | VEZA | WORK/BREAK i ponoć/sedmica totals | OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, ACCOUNTANT | BREAK i WORK interval preko granice | Samo WORK; split prije rounding/CSV | - | API+DB | - | NOT_IMPLEMENTED |
| M03-020 | PRELAZ | Typed entity conflict create/resolve | OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR | Workday/work_entry/tuđi entity type | Key i resolver odgovaraju entitetu | VALIDATION | API+DB | - | NOT_IMPLEMENTED |
| M03-021 | VEZA | Receipt expiry/backfill/purge | Worker; aktivna i neaktivna firma | Result istekao, replay key postoji | Detalj se purge-a; key/hash ostaje | - | DB | - | NOT_IMPLEMENTED |
| M03-022 | PRELAZ | Day-kind correction i project ledger | OWNER, ADMIN | WORK exists; confirmed/unlocked ili LOCKED | Correction je auditujući; locked source ne mijenja se | VALIDATION | API+DB | - | NOT_IMPLEMENTED |
| M03-023 | PRELAZ | Historijski roster i weekStart | PROJECT_MANAGER, OWNER, ADMIN | Assignment važio na izabranom datumu; unos nije ponedjeljak | Historijski roster; API normalizuje week key | - | API+DB | - | NOT_IMPLEMENTED |
| M03-024 | DOZVOLA | Vlastiti dan u single/bulk/week approval | SITE_SUPERVISOR, PROJECT_MANAGER, OWNER, ADMIN | Actor je worker u danu/sedmici | Odbija bez status/cost promjene | FORBIDDEN | API+DB | - | NOT_IMPLEMENTED |
| M03-025 | PRELAZ | Bulk confirm DRAFT day guard | SITE_SUPERVISOR | `status=DRAFT`, approval default SUBMITTED | Dan ostaje nepromijenjen | VALIDATION | API+DB | - | NOT_IMPLEMENTED |
| M03-026 | PRELAZ | Week lock sa SUBMITTED danom | OWNER, ADMIN, PROJECT_MANAGER | Barem jedan dan nije potvrđen | Odluka/lock se odbija | VALIDATION | API+DB | - | NOT_IMPLEMENTED |
| M03-027 | PRELAZ | Sync workday/week gate parity | WORKER / sync actor | Week je APPROVED ili LOCKED | Isti typed gate kao work_entry; nema approval/cost write | CONFLICT | API+DB | - | NOT_IMPLEMENTED |
| M03-028 | PRELAZ | Workday entity conflict bez entry linka | OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR | OPEN conflict nema `work_entry_id` | Confirm ga ipak vidi | VALIDATION | API+DB | - | NOT_IMPLEMENTED |
| M03-029 | UNOS | Pause/finish pogrešnog workday segmenta (F003) | WORKER | Zahtjev cilja jučerašnji OPEN segment preko današnjeg zahtjeva | Odbiti bez zatvaranja ili izmjene tuđeg datuma/segmenta | CONFLICT | API+DB | - | NOT_IMPLEMENTED |
| M03-030 | UNOS | Bulk confirm s DRAFT danom (F002) | SITE_SUPERVISOR | Jedan dan u batchu je DRAFT ili ima OPEN gate | Odbiti cijeli batch; nijedan dan niti ledger red se ne mijenja | VALIDATION_FAILED | API+DB | - | NOT_IMPLEMENTED |
| M03-031 | UNOS | TIMER retry s istim `localId`, drugim payloadom/actionom (F012) | WORKER | Ključ je već vezan za drugi događaj/datum | Vratiti conflict bez drugog segmenta ili promjene | CONFLICT | API+DB | - | NOT_IMPLEMENTED |
| M03-032 | UNOS | `setDayKind` nakon završenog WORK-a (F013) | OWNER/ADMIN | Postoji WORK; correction record nije dostavljen | Odbiti prepis izvora; zahtijevati auditiranu correction/ledger korekciju | CONFLICT | API+DB | - | NOT_IMPLEMENTED |

## Ograničenja dokaza

Navedeni testovi nisu pokrenuti. COVERED označava samo postojanje tačno citiranog `it()` bloka; ostali kriteriji su NOT_IMPLEMENTED dok se ne pronađe test za taj scenario.
