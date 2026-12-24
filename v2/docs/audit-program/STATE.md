# STATE — M08 P0/P1/P2/P3/P5/P6

## Scope and decisions
- Active branch: `arena/a1f60a28-gradix`; base SHA: `6c439a802dcf6dd77dfd16962b6af78ede2f6b2a`.
- D-048 records the approved scope in `ODLUKE.md` after D-047. Approved: P0/F002, P1/F003, P2/F001, P3/F004, P5 tests, P6 M6-conversion verification. P4 and P7 remain out of scope.
- No M6/M11/M12 product code, M7, `.github/`, worker/mobile/workflow changes, `run-tests.mjs`, or spec 08 edits.
- Manual submitted-value changes require a reason and create an append-only `MANUAL` price revision; implied markup is calculated from current direct cost and runs through the same >5%/minimum-markup approval check. The prior approved revision is retained. Currency changes are rejected through this PATCH.
- `SUBMITTED` requires an approved `current_revision` matching the tender value and currency, enforced by the service and an additive database trigger migration.
- Rejected business outcomes from `patchTender` roll back all earlier PATCH writes via a savepoint; validation/authorization failures before writes return without side effects.

## Implemented
- P2/F001: BOQ GET route and service require `tenders.price.manage`; ACCOUNTANT is denied (`2c46f4c`).
- P0/F002: service checks revision number, approval, amount, and currency; `20261127150000_m08_tender_submission_approval_guard` guards direct SUBMITTED inserts/status transitions (`f5019eb`). `20261127160000_m08_submitted_price_revision_guard` additionally guards unapproved price/revision/currency changes while SUBMITTED (`60c1f9a`).
- P1/F003: manual PATCHes call the append-only revision helper in the same transaction; unchanged-price retries do not create revisions. Pending revisions cannot replace a submitted offer. Commits: `892ec69`, with cycle repair `5530e4c`.
- P3/F004: `patchTender` uses `SAVEPOINT tender_patch` and rolls back preceding PATCH writes when status/price business rules reject the request (`bc6931c`).
- P5: coverage includes missing deadlines, outcome/status mismatch and absence, obligation retry/no-op, roles, cross-tenant denial, and anonymous PATCH.
- P6: conversion integration coverage checks latest approved contract value despite a newer pending revision, BOQ price without unit cost, fallback phase, and idempotent retry.
- `04-MATRICA.md` reflects test coverage but distinguishes test existence from runtime proof.

## Migracije
- Dodane su `20261127150000_m08_tender_submission_approval_guard/migration.sql` i `20261127160000_m08_submitted_price_revision_guard/migration.sql`.
- Prva kreira `public.tender_submission_approval_guard()` i `BEFORE INSERT OR UPDATE OF status` trigger istog imena na `public.tenders`; provjerava odobrenu aktuelnu reviziju pri ulasku u `SUBMITTED`.
- Druga kreira `public.tender_submitted_price_revision_guard()` i `BEFORE UPDATE OF current_revision, submitted_value_cents, currency_code` trigger istog imena; štiti već `SUBMITTED` tender od neodobrene promjene. Ne zamjenjuje prvi trigger.
- Imena funkcija i triggera su različita; nema duplog kreiranja istog objekta. Oba su aditivna, bez backfill-a ili revalidacije postojećih redova.
- Nazivi `20261127150000` i `20261127160000` su poslije M05 `20261127140000_m05_f001_f002_guards`, ali prije F11 koji počinje `20261128100000_f11_search_reports_foundation`; zadnja postojeća migracija je `20261202100000_m09_fault_estimate_actual_separation`. Nova baza primjenjuje ih prije F11 po sortiranom nazivu; na već naprednoj bazi se postojeće migracije ne ponavljaju. F11 ne mijenja ove M08 funkcije/triggere, pa nakon primjene oba guarda čuvaju isto buduće ponašanje; postojeće loše vrijednosti se ne popravljaju retroaktivno.
- Ako vlasnik odobri novi naziv za drugu migraciju, kandidat poslije zadnje postojeće je `20261202110000_m08_submitted_price_revision_guard`. Ne preimenovati dok vlasnik ne potvrdi: ako je već primijenjena, promjena imena može je ponovo pustiti kroz `db-apply`.

## Verifikacija
- Fokusirani tender unit testovi: **17 passed**; domain tender-calculation testovi: **17 passed**.
- Puni lokalni web test run: **486 passed**, **588 skipped** (79 fajlova / 81 PostgreSQL integration suite preskočeni jer `DATABASE_URL` i `DATABASE_ADMIN_URL` nisu postavljeni); exit 0. Ovo ne potvrđuje DB ponašanje.
- `corepack pnpm --filter @gradix/web typecheck`: passed; `corepack pnpm check-cycles`: passed.
- **CI crven (run 50770591354), uzrok nepotvrđen, M08 nije dokazan.** Test step pao; attempt 2 pao na istom koraku. Preuzimanje artefakta/loga završilo je EOF-om; anotacije su generičke i tačan test nije poznat.
- `report-flow` run `50770591626`: success. Raniji repair CI runovi `50767988488` i `50769513304` pali su na test step-u; report-flow `50767988361` i `50769513512` su prošli.
- F001–F004 i repair commitovi su pushani na `arena/a1f60a28-gradix`; PR nije otvoren, stash nije diran. Ovaj housekeeping mijenja samo dokumente i ne dokazuje M08.
- `MODE.txt` je `IMPL M08`; historijski M09 CI nije dokaz za M08.

## Sljedeće
- Vlasnik treba potvrditi ili odbiti predloženi naziv migracije; do tada ne preimenovati već primijenjenu migraciju.
- Prije bilo kakvog budućeg M08 popravka/test promjene pribaviti tačan test koji je pao u run `50770591354`; housekeeping ne pokreće novi CI osim onoga što pokrene dokumentacijski push.
- M08 se ne može označiti runtime-dokazanim dok CI ne bude zelen i PostgreSQL lifecycle/pricing/conversion provjere, uključujući direktne trigger-e i M6 konverziju, ne prođu.
