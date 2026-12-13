# STATE — M09 P1/P5

## Završeno
- Vlasnik je potvrdio D-047 datum 2026-12-13; scope ostaje P1 (M09-F001–F003) i P5.
- P1/P5 poslovna osnova je commit `40f1da4`; najnovija lokalna provjera je pushani SHA `accf3f9`.
- Migracija `20261202100000_m09_fault_estimate_actual_separation` koristi `CREATE OR REPLACE FUNCTION`.
- Migracija ne radi backfill niti mijenja postojeće poslovne redove; zapisuje samo verziju migracije.
- `00-UKRSTENO.md` bilježi privremeni S3 za stare naloge bez backfill-a i UTC datum knjiženja (P4).
- POST `/api/service-orders` izlaže `PLANNED_COST_INVALID` samo za negativan predračun; katalog/status su HTTP 400.
- `m09-p1-deep.spec.ts` pokriva tri API-kreirana scenarija, bez seed ID-jeva, uz `@deep-mehanizacija`.
- CI `49155752429` pao je na dvije stare web integracijske asercije; mapiranje je suženo i negativna asercija ažurirana.
- CI `49158755539` je zelen za SHA `accf3f93484b6475c0f7fc64cddcb218ceaacaf9`.
- E2E anotacija `@deep-mehanizacija` javlja 24 prolaza; DB test korak, a11y i oba preflight koraka su uspješni.
- Raw log download vraća EOF; tačne `[db-test-summary]` i `[web-db-test-summary]` linije nisu provjerene.
- Workflow je koristio `REQUIRE_DB_TESTS=1`; oba runnera padaju ako je bilo DB testova preskočeno.
- `stash@{0}` ostaje netaknut; P2/P3/P4/P6 nisu odobreni.

## U radu
- Vizuelni pregled `mehanicar@demo.test` i `vlasnik@demo.test` nije izvršen; navesti ih kao ručni PR pregled.
- Attempt 1 u `49100402217` imao je pad u `packages/db`; test nije utvrđen jer log nije dostupan.
- Svaki novi commit na grani traži novi push CI; PR ostaje blokiran dok taj CI ne bude zelen.

## Sljedeće
1. Pushati samo `arena/7b5ea9bf-gradix` i provjeriti CI na njegovom najnovijem SHA.
2. Ako je CI zelen, otvoriti PR `arena` → `v2-bootstrap` s run/SHA, migracijom, E2E i vizuelnim pregledom.
3. Ne merge-ovati PR.

## Pitanja za vlasnika
- Za `49100402217` attempt 1 i dalje nema dovoljno dokaza da se imenuje konkretan DB test.
