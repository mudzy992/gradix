# STATE — M09 P1/P5

## Završeno
- Vlasnik je potvrdio D-047 datum 2026-12-13; scope ostaje P1 (M09-F001–F003) i P5.
- P1/P5 poslovna osnova je `40f1da4`; remote osnova `32555b9` ima zeleni CI.
- Migracija koristi `CREATE OR REPLACE FUNCTION`; nema backfill-a ni izmjene postojećih poslovnih redova.
- `00-UKRSTENO.md` bilježi privremeni S3 za postojeće naloge bez backfill-a i UTC datum knjiženja (P4).
- Novi `m09-p1-deep.spec.ts` sadrži tri API-kreirana scenarija, bez seed ID-jeva, tagovana `@deep-mehanizacija`.
- Commit `2bb0b11` je pushan na `arena/7b5ea9bf-gradix`; `stash@{0}` ostaje netaknut.
- CI `49155752429` za SHA `2bb0b11` pao je u web integracijskim testovima.
- Anotacije izdvajaju testove za neparsabilan i negativan predračun; oba su očekivala `VALIDATION_FAILED`.
- Nema anotacije o padu `packages/db`. Log download vraća EOF; summary brojevi nisu potvrđeni.
- E2E, a11y i završni preflight bili su preskočeni nakon pada testova.
- Vlasnik je odobrio usko razlikovanje negativnog iznosa od neparsabilnog unosa i izmjenu jedne postojeće integracijske asercije.

## U radu
- Ruta sada mapira samo validno formatiran negativan predračun na `PLANNED_COST_INVALID`; neparsabilan unos zadržava `VALIDATION_FAILED`.
- Negativni POST test u `f8-service-orders.integration.test.ts` očekuje `PLANNED_COST_INVALID`; ostala poslovna ponašanja nisu mijenjana.
- Lokalno su prošli web typecheck/ESLint, contracts (22/22), OpenAPI check, Playwright discovery (6 projekcija), audit lint i `git diff --check`.
- Novi integracijski test i E2E nisu izvršeni protiv lokalne baze; treba ih potvrditi na novom CI SHA.
- `49100402217` attempt 1 pao je u `packages/db`; konkretan test nije potvrđen zbog nedostupnog loga.

## Sljedeće
1. Pregledati diff, commitovati izmjene bez `[skip ci]` i pushati samo `arena/7b5ea9bf-gradix`.
2. Na novom SHA potvrditi oba DB summary-ja sa `skipped=0`, P1 E2E, a11y i preflight.
3. Tek nakon zelenog CI-ja otvoriti PR `arena` → `v2-bootstrap`; ne merge-ovati.

## Ograničenja
- P2/P3/P4/P6 nisu odobreni; M09 matrica nije zatvorena na osnovu P1/P5 dokaza.
- Vizuelni pregled `mehanicar@demo.test` i `vlasnik@demo.test` treba navesti u PR opisu; nije potvrđen u ovom radu.

## Pitanja za vlasnika
- Za CI `49100402217` attempt 1 još nema loga; konkretan DB test nije potvrđen.
