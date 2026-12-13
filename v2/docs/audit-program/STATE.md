# STATE — M09 P1/P5

## Završeno
- Vlasnik je potvrdio D-047 datum 2026-12-13; scope ostaje P1 (M09-F001–F003) i P5.
- P1/P5 poslovna osnova je `40f1da4`; ažurirana remote osnova `32555b9` već ima zeleni CI.
- Migracija koristi `CREATE OR REPLACE FUNCTION`; nema backfill-a ni izmjene postojećih poslovnih redova.
- `00-UKRSTENO.md` bilježi privremeni S3 za postojeće naloge bez backfill-a i UTC datum knjiženja (P4); ništa nije popravljeno.
- Vlasnik je odobrio da POST `/api/service-orders` izloži `PLANNED_COST_INVALID`; zatvoreni contracts katalog sada ga definiše kao HTTP 400.
- Novi `e2e/m09-p1-deep.spec.ts` ima tri API-kreirana P1 scenarija, bez seed ID-jeva; označen je `@deep-mehanizacija`.
- P2/P3/P4/P6 ostaju neodobreni; M09 matrica nije zatvorena na osnovu P1/P5 dokaza.

## U radu
- Grana je na `origin/arena/7b5ea9bf-gradix` (`32555b9`); ranije nepovezane izmjene sačuvane su u `stash@{0}`.
- API ugovor, docs i test su lokalno izmijenjeni; još nema commita ni novog CI runa.
- Lokalno prolaze web typecheck, contracts 22/22, ESLint, OpenAPI check i Playwright test discovery (6 projekcija).
- Ciljani Playwright nije izvršen lokalno; obavezna je puna CI provjera na push SHA.
- Attempt 1 u `49100402217` pao je u `v2/packages/db`; anotacije nisu imenovale test, pa identitet ostaje nije provjeren.

## Sljedeće
1. Pokrenuti audit lint/diff check i provjeriti tačan diff u dozvoljenim fajlovima.
2. Commitovati bez `[skip ci]` i pushati samo `arena/7b5ea9bf-gradix`.
3. Na novom SHA potvrditi zelene DB/web DB summaries (skipped=0), E2E, a11y i preflight.
4. Tek na zelenom CI-ju otvoriti PR `arena` → `v2-bootstrap`; ne merge-ovati.

## Pitanja za vlasnika
- Za pokušaj 1 još nije dostavljen job log; ne tvrditi koji je DB test pao.
