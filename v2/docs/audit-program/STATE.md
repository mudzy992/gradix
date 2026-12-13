# STATE — M09 P1/P5

## Završeno
- D-047: samo P1 (M09-F001–F003) i P5; P2/P3/P4/P6 nisu odobreni. Bez M6/M11/M12/M7 koda.
- A0: ne mijenjati service/stock/equipment dozvole ni route guardove. A1: bez nove cancel rute/UI-ja; reject ostaje.
- Branch `arena/7b5ea9bf-gradix`; test-only baseline commit `8d0ec2a654e73deb1d4f767dfbd52dc8d7137db3`.
- [CI 49043283969](https://github.com/mudzy992/gradix/actions/runs/49043283969) dokazao crveni PostgreSQL baseline prije popravki:
  - total 0 uz procjenu 700 KM knjižio je 70000, očekivano 0/POSTED;
  - neparsabilan i negativan POST vratili su 200 i napravili nalog, očekivano 400 i nula naloga;
  - PATCH je ostavio OPEN approval na 70000, očekivano 80000.
- Check anotacije su dokaz ishoda; GitHub log download je vraćao EOF. Push run `49043244068` je otkazan u setup-node.
- [MinIO/report 49043244047](https://github.com/mudzy992/gradix/actions/runs/49043244047) prvi put pao je na registry `retry-after`.
  Rerun je prošao MinIO setup i report-flow.
- Lokalne provjere patcha: typecheck, ciljani ESLint, audit lint, matrix parity, app coverage i `git diff --check` su prošli.

## U radu
- P1 kod je lokalno izmijenjen; M09 `service-order-transaction.ts` koristi postojeći M6 `postCost` API sa stvarnim totalom i nulom.
- M09 upis bira samo project ID ili machine ID; `cost-entry-service.ts` nije izmijenjen.
- E2E provjerava APPROVED fault→jedan nalog, jedan mašinski ledger zapis, jedan PART i jedan OUT poslije retryja.
- Servisni detalj izlaže `machine_id` i broj aktivnih ledger redova radi E2E asercija; projektni DB test traži `machine_id = NULL`.
- `mehanicar@demo.test` je u demo seedu; test je pod `@deep-mehanizacija`, workflow nije mijenjan.
- Playwright `--list` našao je 18 desktop/mobile testova, ali nijedan E2E nije izvršen lokalno.
- DB runner: 0 passed, 0 failed, 24 skipped (0 executed), izlaz 1; lokalni PostgreSQL nije dostupan.
- Izmjene su necommitovane i nisu pokrenute u CI-ju. Matrica ostaje otvorena do zelenog CI-ja.

## Sljedeće
1. Pregledati diff i pushati samo na `arena/7b5ea9bf-gradix`.
2. U CI-ju izvršiti ciljane PostgreSQL testove i `@deep-mehanizacija`; sačekati zeleni CI i report-flow.
3. Tek poslije zelenog CI-ja ažurirati matricu/ukršteni registar i razmotriti PR ka `v2-bootstrap`.

## Pitanja za vlasnika
- Nema otvorenih odluka za P1/P5; A0/A1 su fiksirani iznad.
