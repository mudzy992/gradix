# STATE — M06

## Završeno
- D-044 dopušta P1/P2/P3/P5; P4, PM COMPANY opseg i WORKDAY iznosi nisu odobreni.
- M06 S2 helper/rute/testovi su ranije implementirani; F001 je i dalje privremeni S0.
- Matrica sada ima 37 COVERED redova; M06-100/101 bilježe PM PROJECTS i zatvoren projekat.
- Dodana su 3 Playwright testa i idempotentni troškovni seed; nije dodana migracija.
- M06 Playwright anker je upisan u INVENTAR.md; matrica jasno odvaja postojanje testa od izvršenja.
- Lokalno: typecheck, lint, build, 15 fokusiranih testova, a11y 202/202; Playwright discovery 20.

## U radu
- Paket je necommitovan na `arena/7b5ea9bf-gradix`, iznad `bc694e879e63e18ccf6b1bf1425ef1a3e6642912`.
- DB seed i browser E2E nisu pokrenuti: DB URL nije postavljen; Docker i psql nisu dostupni.
- CI `47578421666` prolazi za SHA `1bba97602f35c57b9a9810145710fbf5646362e5`, ne za ovaj paket.
- `[db-test-summary]`, `[web-db-test-summary]` sa `skipped=0`, E2E shardovi i preflight za ovaj SHA nisu provjereni.
- Quality application registry nije izmijenjen; M06 anker je evidentiran u dozvoljenom modulsko-audit inventaru.
- M06-F001 ostaje privremeni S0; M06-F002 privremeni S2 do vlasničke potvrde.
- Širi RLS runtime, deploy, Coolify pilot i vizuelni pregled nisu provjereni.
- Čitanje branch protection za `v2-bootstrap` vratilo je HTTP 403; zaštita nije provjerena.
- PM COMPANY opseg i WORKDAY iznosi ostaju otvoreni; `ODLUKE.md` nije mijenjan.

## Sljedeće
1. Stage samo M06 fajlove; commit uz pre-commit hook, bez bypassa, pa push na istu granu.
2. Pokrenuti CI za tačan SHA i pregledati imenovane logove/summaries.
3. Otvoriti PR ka `v2-bootstrap` samo uz tačan green CI i potvrđenu required-CI zaštitu; ne mergeati.
4. Nakon CI-ja ažurirati run ID u STATE/matrici; dostaviti Coolify vizuelne provjere po seeded rolama.

## Pitanja za vlasnika
- Potvrditi privremeni S2 za M06-F002 i pregled PROJECTS opsega; F001 ostaje privremeni S0.
- Dostaviti izvor D-044 ako datum/obim `(provjeriti)` treba drugačije evidentirati.
