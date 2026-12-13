# STATE — M09 P1/P5

## Završeno
- D-047 odobrava samo P1 (M09-F001–F003) i P5; P2/P3/P4/P6 nisu odobreni.
- A0: bez izmjena service/stock/equipment dozvola i route guardova. A1: nema nove cancel rute/UI-ja.
- Branch `arena/7b5ea9bf-gradix`; baseline `8d0ec2a`, P1/P5 implementacija `ffad3bb`.
- [CI 49043283969](https://github.com/mudzy992/gradix/actions/runs/49043283969) potvrdio je crveni DB baseline za F001–F003.
- [CI 49045154839](https://github.com/mudzy992/gradix/actions/runs/49045154839): DB je prošao; P5 E2E našao je 712.00 umjesto 12.00.
- Migration `5918a84` odvaja planned fault estimate od incurred external/total cost.
- [CI 49046560186](https://github.com/mudzy992/gradix/actions/runs/49046560186) otkrio je da F8 fixture nije seedao matching M05 approval; E2E je preskočen.
- Commit `40f1da4` dodao je matching approval fixture prije APPROVED statusa.
- [CI 49100402217 attempt 1](https://github.com/mudzy992/gradix/actions/runs/49100402217) pao je na DB test koraku; log download je završio EOF.
- [CI 49100402217 attempt 2](https://github.com/mudzy992/gradix/actions/runs/49100402217/attempts/2) prošao je DB testove i Playwright E2E.
- [Report-flow 49100402232](https://github.com/mudzy992/gradix/actions/runs/49100402232) prošao.
- P1 koristi postojeći M6 `postCost`; `cost-entry-service.ts` nije mijenjan u M09 patchu.
- P5 E2E asertuje machine-only ledger (`project_id=null`, `machine_id` tačan) i tačan PART OUT source ID.

## U radu
- D-047 P1/P5 je CI-verificiran; ovo ne zatvara cijeli M09 audit ni neodobrene pakete.
- Matrica ažurirana za P1 `M09-001–003` i P5 `M09-060–062`; ostali redovi ostaju otvoreni.
- Lokalni typecheck, cilj. ESLint, audit lint, matrix parity, app coverage i diff check prošli.
- Lokalni PostgreSQL nije dostupan: targeted runner imao je 0 izvršenih / 24 skipped / exit 1; to nije prolaz.
- Report run `49045154877` je prolazio; MinIO rate-limit u `49043244047` je riješen rerunom.

## Sljedeće
1. Ne širiti D-047 scope: P2/P3/P4/P6 i preostali `NOT_IMPLEMENTED` redovi ostaju otvoreni.
2. Svaku novu M09 izmjenu vezati za zasebno odobrenje i odgovarajuće CI dokazivanje.
3. Ne označavati cijelu M09 matricu zatvorenom na osnovu P1/P5 CI-ja.

## Pitanja za vlasnika
- Nema otvorenih odluka za odobreni D-047 P1/P5 scope.
