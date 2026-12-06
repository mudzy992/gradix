# STATE — M06

## Završeno
- D-044 dopušta P1/P2/P3/P5; P4, PM COMPANY opseg i WORKDAY iznosi nisu odobreni.
- M06 PROJECTS scope implementiran; 3 E2E scenarija i idempotentni troškovni seed postoje.
- M06 nema novu migraciju; raniji lokalni typecheck/lint/build i 15 fokusiranih testova prošli.
- Raniji lokalni a11y 202/202 i Playwright discovery 20 prošli.
- CI run `47679334406` / SHA `2e1ea397770850b8e619709b63c9a6d2ca95f2ab` ima metadata `success`.
- M06-F001: dokazano u CI-ju (run 47679334406); čeka vlasnički vizuelni pregled na Coolifyju.
- M06-F002 ostaje PRIVREMENI S2 do vlasnikove potvrde.

## U radu
- GitHub job metadata: Playwright/E2E, a11y i oba runtime preflight koraka `success`.
- Dostavljeno: db-test-summary 88/0/0; web-db-test-summary 563/0/0; 13 fajlova ✓;
  E2E `@deep` 20 passed; a11y 202.
- Log API završio EOF; navedeni pojedinačni sažeci su **nije provjereno**; tražiti arhivu.
- DB/RLS izvan provjerenih metapodataka, Coolify deploy i vlasnički pregled nisu provjereni.
- Pet postojećih checker upozorenja, bez gašenja, objašnjeno je u `INVENTAR.md`.
- PR još nije otvoren; otvarati tek nakon zelenog CI-ja na novom SHA.

## Sljedeće
1. Stage-ovati samo četiri tražena dokumenta; commit bez `[skip ci]`.
2. Pushati `arena/7b5ea9bf-gradix`; čekati zelen CI za novi SHA, pa otvoriti PR ka `v2-bootstrap`.
3. U PR uključiti SHA/run, provjerene job metapodatke, sažetke s oznakom `nije provjereno`, E2E,
   `RUN_MIGRATIONS=true`, status migracije i Coolify pregled.
4. Ne merge-ovati; vlasnik ponovo pokreće `v2/infra/docker/seed-demo-full.sh` na Coolifyju.

## Šta vlasnik pregleda na Coolifyju (nije izvršeno)
1. Ponovo pokrenuti `v2/infra/docker/seed-demo-full.sh` za seed fixtures.
2. Potvrditi deploy `RUN_MIGRATIONS=true`; M06 ne uvodi migraciju.
3. `voditelj@demo.test`: Dionica se vidi, Most se skriva; direktni Most API vraća 403.
4. `racunovodja@demo.test`: seeded trošak se vidi; ručni POST vraća 403, ledger ostaje isti.
5. `vlasnik@demo.test`: Most je FINISHED; ručni POST vraća 400 `VALIDATION_FAILED`, bez nuspojave.

## Pitanja za vlasnika
- Dostaviti arhivu CI loga run 47679334406 radi provjere detaljnih sažetaka.
- Potvrditi F002 PRIVREMENI S2; pregledati F001 na Coolifyju (nije vlasnički zatvoren).
- Dostaviti izvor D-044 ako datum/opseg treba drugačije evidentirati.
