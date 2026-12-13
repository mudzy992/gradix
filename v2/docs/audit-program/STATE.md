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
- [CI 49045154839](https://github.com/mudzy992/gradix/actions/runs/49045154839): lint/typecheck i API+DB su prošli; P5 E2E pao je na desktopu i mobileu.
- P5 je očekivao 12.00, ali dobio 712.00: fault trigger je preselio estimate u `external_cost_cents`.
- [CI 49046560186](https://github.com/mudzy992/gradix/actions/runs/49046560186) pao je u F8 testu: fixture nije imao M05 approval od 70000.
  E2E je preskočen.
- [Report 49046560177](https://github.com/mudzy992/gradix/actions/runs/49046560177) prošao.
- Prvi report run `49043244047` pao je na registry rate-limit; rerun je prošao.

## U radu
- P1: M09 `service-order-transaction.ts` koristi postojeći M6 `postCost` API sa izvedenim totalom, uključujući nulu.
- M09 upis bira samo project ID ili machine ID; M6 `cost-entry-service.ts` nije izmijenjen.
- M09 migration odvaja fault estimate (`amount_cents`) od actual external/total costa, koji počinje na 0.
- F8 DB test traži estimate 70000, external 0 i total 0; test sada seed-a matching M05 approval request.
- P5 E2E traži samo jedan ledger subject (project ili machine), jedan entry i tačan PART/OUT source ID.
- E2E je pod `@deep-mehanizacija`; koristi seeded `mehanicar@demo.test`. Workflow nije mijenjan.
- Nakon fixture korekcije lokalno su prošli typecheck, ciljani ESLint, audit lint, matrix parity, app coverage i diff check.
- Lokalni PostgreSQL nije dostupan: ciljano `REQUIRE_DB_TESTS=1` dalo je 0 executed / 24 skipped / exit 1.
- Migration commit `5918a84` je pushan; matching M05 approval fixture je dopunjen i čeka follow-up CI. Matrica ostaje otvorena.

## Sljedeće
1. Pokrenuti CI za fixture korekciju i sačekati PostgreSQL testove, P5 E2E i report-flow.
2. Potvrditi zeleno za cijeli CI; E2E/DB skip ne računati kao prolaz.
3. Tek nakon zelenog CI-ja ažurirati matricu/ukršteni registar i razmotriti PR ka `v2-bootstrap`.

## Pitanja za vlasnika
- Nema otvorenih odluka za P1/P5; A0/A1 su fiksirani iznad.
