# STATE — M09 P1/P5

## Završeno
- D-047: samo P1 (M09-F001–F003) i P5; P2/P3/P4/P6 nisu odobreni. Bez M6/M11/M12/M7 koda.
- A0: ne mijenjati service/stock/equipment dozvole ni route guardove. A1: bez nove cancel rute/UI-ja; reject ostaje.
- Branch `arena/7b5ea9bf-gradix`; baseline commit `8d0ec2a`, prvi P1/P5 patch `ffad3bb`.
- [CI 49043283969](https://github.com/mudzy992/gradix/actions/runs/49043283969) dokazao crveni PostgreSQL baseline prije popravki:
  - total 0 uz procjenu 700 KM knjižio je 70000, očekivano 0/POSTED;
  - neparsabilan i negativan POST vratili su 200 i napravili nalog, očekivano 400 i nula naloga;
  - PATCH je ostavio OPEN approval na 70000, očekivano 80000.
- Check anotacije daju ove ishode; GitHub log download je vraćao EOF. Push run `49043244068` je otkazan u setup-node.
- [CI 49045154839](https://github.com/mudzy992/gradix/actions/runs/49045154839): lint/typecheck i API+DB testovi prošli; P5 E2E pao je na desktopu i mobileu.
- P5 je očekivao ledger 12.00, ali dobio 712.00: fault→order trigger je preselio fault estimate i u `external_cost_cents`.
- [Report 49045154877](https://github.com/mudzy992/gradix/actions/runs/49045154877) prošao.
- Prvi report run `49043244047` pao je na registry rate-limit; rerun je prošao.

## U radu
- P1: M09 `service-order-transaction.ts` koristi postojeći M6 `postCost` API sa izvedenim totalom, uključujući nulu.
- M09 upis bira samo project ID ili machine ID; M6 `cost-entry-service.ts` nije izmijenjen.
- Follow-up dodaje M09 migration: fault estimate ostaje `amount_cents`; novo fault nalogom otvoreno počinje sa actual costom 0.
- DB test potvrđuje estimate 70000, external cost 0 i total 0; P5 E2E traži project OR machine, count 1, jedan PART/OUT retry.
- E2E je pod `@deep-mehanizacija`; koristi seeded `mehanicar@demo.test`. Workflow nije mijenjan.
- Lokalno typecheck, ciljani ESLint, audit lint, matrix parity, app coverage i diff check su prošli.
- Lokalni PostgreSQL nije dostupan: ciljano `REQUIRE_DB_TESTS=1` dao je 0 executed / 24 skipped / exit 1.
- Follow-up migration/test izmjene su necommitovane. Matrica ostaje otvorena do zelenog CI-ja.

## Sljedeće
1. Pregledati i commitovati samo M09 migration, DB assertion, E2E assertion i ovaj status.
2. Pushati na `arena/7b5ea9bf-gradix`; zahtijevati zelene PostgreSQL testove, `@deep-mehanizacija` i report-flow.
3. Tek nakon zelenog CI-ja ažurirati matricu/ukršteni registar i razmotriti PR ka `v2-bootstrap`.

## Pitanja za vlasnika
- Nema otvorenih odluka za P1/P5; A0/A1 su fiksirani iznad.
