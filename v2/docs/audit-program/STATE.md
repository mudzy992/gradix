# STATE — M06

## Završeno
- D-044 dopušta P1/P2/P3/P5; P4, PM COMPANY opseg i WORKDAY iznosi nisu odobreni.
- M06 S2 helper/rute/testovi su ranije implementirani; F001 je i dalje privremeni S0.
- Matrica ima 37 COVERED redova; M06-100/101 pokrivaju PM PROJECTS i zatvoren projekat.
- Dodana su 3 Playwright testa i idempotentni troškovni seed; migracija nije dodana.
- M06 Playwright anker je upisan u INVENTAR.md; test postoji nije isto što i izvršen.
- Lokalno: typecheck, lint, build, 15 fokusiranih testova, a11y 202/202; discovery 20.

## U radu
- P1 paket `ce90418`; stanje je gurnuto na `arena/7b5ea9bf-gradix`.
- [CI 47677420012] SHA `5df7f3a38b82ea3a41ed576cd8e298bc0aa06f4b`: workflow success.
- GitHub job metadata: E2E Playwright, pristupačnost i oba runtime preflight koraka imaju status success.
- Log API vraća EOF; `[db-test-summary]`, `[web-db-test-summary]` i `skipped=0` nisu provjereni.
- Lokalni DB seed/browser E2E nisu pokrenuti: DB URL nije postavljen, Docker/psql nedostaju.
- Quality application registry nije izmijenjen; anker je u modulsko-audit inventaru.
- M06-F001 je privremeni S0; M06-F002 privremeni S2 do vlasničke potvrde.
- Širi RLS runtime, deploy, Coolify pilot i vizuelni pregled nisu provjereni.
- `v2-bootstrap`: `protected=false`, branch rules `[]`, repository rulesets `[]`; PR nije otvoren.
- PM COMPANY opseg i WORKDAY iznosi su otvoreni; `ODLUKE.md` nije mijenjan.

## Sljedeće
1. Ne otvarati PR dok `v2-bootstrap` nema required-CI zaštitu; nikad ne mergeati.
2. Coolify pregled: PM vidi Dionicu, ne Most; ACCOUNTANT vidi seeded trošak, bez ručnog unosa; OWNER ne knjiži na FINISHED Most.
3. Ako se zaštita uključi, provjeriti sačuvane summaries/logove za tačan SHA prije PR-a.

## Pitanja za vlasnika
- Omogućiti required-CI zaštitu na `v2-bootstrap` prije bilo kakvog PR-a.
- Potvrditi privremeni S2 za M06-F002 i PROJECTS pregled; F001 ostaje privremeni S0.
- Dostaviti izvor D-044 ako datum/obim `(provjeriti)` treba drugačije evidentirati.
