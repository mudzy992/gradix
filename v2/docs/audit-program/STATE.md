# STATE — Etapa B / M06

## Završeno
- R0–R6 završeni; M1–M4 su statički auditi bez runtime provjera.
- M5 matrica ima 44 reda; M7 60. Bazni dokumenti M06–M12 i `00-UKRSTENO.md` pushani su prije S2.
- Part D: M09 ima 68 redova, M10 109; M06 S2 je dodao M06-096–099.
- M06 S2 uvodi sesijski PROJECTS scope za projektne/finansijske GET i POST/PATCH, faze i close/reopen.
- Postojeći role gateovi i COMPANY/WORKDAY pravila nisu prošireni; F5 RLS ostaje tenant-only.
- M06 matrica bilježi 35 COVERED redova uz testove. `COVERED` nije dokaz DB runtime zaštite.
- M06 unit/service testovi: 10 passed; 6 PostgreSQL testova nisu pokrenuti.
- Web typecheck/lint/build, a11y (202), mobile typecheck/testovi (153), cycle check i tenant SQL source scan prošli.
- `audit-lint --all` prolazi (62 fajla); `git diff --check` je čist. DB katalog check je skipped; ishodi u `06-projekti/01-AUDIT.md`.

## U radu
- M06-F001 ostaje privremeni S0 do zelenog PostgreSQL integracionog testa; M06 nije proglašen gotovim.
- Docker i DB URL-ovi nisu dostupni; 6 M06 DB testova nije pokrenuto.
- Nema PostgreSQL/RLS runtime provjere, deploya ni pilota.
- S2 kodne i dokumentacijske izmjene na ovoj grani još nisu commitane.

## Sljedeće — vlasnikov live-review M06
1. PM sa `scope=PROJECTS`, dodijeljen samo A: lista, troškovi i budžet prikazuju samo A.
2. PM čita troškove/budžet/BOQ/profitabilnost B, šalje budget POST ili stornira trošak B: `403`, bez finansijskog payloada.
3. Provjeriti da nema budžetske revizije, storno reda, izmjene originala, audit uspjeha ni obavještenja.
4. OWNER provjerava postojeće COMPANY tokove za A i B; zabilježiti rezultat pregleda.
5. PM COMPANY scope i WORKDAY iznosi ostaju P0 odluke, izvan ovog pregleda.

## Pitanja za vlasnika
- G0/M1: pilot ref/deploy, C.1 odobrenje i runtime preflight nisu potvrđeni; M1 runtime nedostaje.
- M2: active/missing, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: F001–F015 su privremeni; snapshot, lock, correction, receipt ACL i D-039 ownership su otvoreni.
- M4: F001–F012 čekaju trijažu; bulk, offboarding, retencija, supervisor i PPE su otvoreni.
- M5: F001/F002 S0 kandidati, F003 S1; pragovi, revise i susjedne rute su otvoreni.
- M6: P0 odluka za PM COMPANY i WORKDAY iznose; F5 RLS tenant-only; live-review nije obavljen.
- M7: F001 S1 (WEEKLY preko mjeseca), F002 S2; D-042 export nema ciljanu runtime provjeru po ulozi.
- M8/M12: CLIENT/partner roles, activity/kind i warranty reminder; M12 risky-project PM/ACCOUNTANT scope, expiring guarantees i izvori podsjetnika.
- M9: F001–003 S0, F004–008 S1, F009 S2 privremeni; roles, cancel/reject i COMPANY scope otvoreni.
- M10: role/spec, HSE_REPORT/M2, authority datum, audit/KPI, količine i reminder primaoci/izvor čekaju odluku/test.
- M11: SITE/CENTRAL/TANK scope, ACCOUNTANT cijena, partner roles, M1 prilog i ručni multi-warehouse IN/OUT otvoreni.
