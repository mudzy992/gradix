# STATE — M09 P1/P5

## Završeno
- D-047 odobrava samo P1 (M09-F001–F003) i P5; P2/P3/P4/P6 nisu odobreni.
- A0: dozvole za service/stock/equipment rute se NE mijenjaju u ovoj fazi.
- A1: nema nove cancel rute ni UI-ja u ovoj fazi.
- Etapa A mapa ruta, servisa, rola i testnih ankera je u `09-servis-odrzavanje/03-PLAN.md`.
- Grana `arena/7b5ea9bf-gradix`; početni HEAD `a8d6dd4881f5967f02646ea2b059cff722144aee`.
- Bazni [CI 49041431751] pao je na DB testovima; log je EOF, uzrok nije poznat i nije M09 dokaz.
- Odvojeni report-flow [CI 49041431757] je prošao; ne dokazuje M09.
- Lokalno nema DB env, `psql`, `pg_isready` ni Docker; Corepack pnpm je 9.15.0.

## U radu
- Produkcijski kod nije mijenjan; četiri P1 regresije su dodane u `f8-service-orders.integration.test.ts`.
- Lokalni izlaz: `[web-db-test-summary] PostgreSQL web integration tests: 0 passed, 0 failed, 24 skipped (0 executed; 24 total in 1 integration suites).`
- `REQUIRE_DB_TESTS=1` završio izlazom 1; P1 red ponašanje nije provjereno.
- P1 red ponašanje nije provjereno: lokalno nema baze, a CI testovi još nisu pokrenuti na izmjenama.

## Sljedeće
- Pokrenuti CI na ovoj arena grani i zabilježiti svako novo ime/izlaz; ne popravljati prije crvenog DB dokaza.
- P1: tačna nula u M6 ledgeru; odbijanje neparsabilnog/negativnog predračuna bez upisa;
  PATCH obnavlja approval i ne dopušta start na osnovu stare odluke.
- P5: tačno jedan APPROVED fault→nalog, jedan M6 zapis (projekat ili mašina), idempotentan servisni OUT.
- Dodati Playwright test u `@deep-mehanizacija`; bez workflow izmjene; E2E seed samo u `apps/web/scripts`, idempotentno.
- Nakon zelenog CI-ja osvježiti matricu, ukršteni registar i INVENTAR; tek tada otvoriti PR ka `v2-bootstrap`.

## Pitanja za vlasnika
- Nema otvorenih odluka za odobreni P1/P5 obim; A0/A1 su fiksirani iznad.
