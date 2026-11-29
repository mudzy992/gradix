# M06 — Plan verifikacije projektnog scopea

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), `ODLUKE.md` D-041/D-043, specifikacija 06 §3.

**Status:** plan audita i verifikacije, nije odobrenje poslovnih izmjena. Kodiranje ostaje iza **`KREĆEMO U KODIRANJE: 6`**.

| Faza | Aktivnost | Dokaz/izlaz | Kapija |
|---|---|---|---|
| P0 — vlasničke odluke | Odlučiti PM `COMPANY` scope i vidljivost pojedinačnog/agregatnog `WORKDAY` iznosa | Dopunjena `ODLUKE.md`; verzija i vlasnik odluke | Bez odgovora nema promjene ugovora podataka |
| P1 — scope helper | Jedan server-side project-scope helper mora pokriti i finansijska čitanja i sva projektna pisanja; uključiti `ctx.projectIds` i stabilan rejection code. Pregledati API i servisne putanje, a tenant RLS ne smatrati project scopeom | Ruta/helper mapiranje; tenant-only RLS evidence; primijenjena DB politika ostaje neprovjerena | Statička migracija nije runtime RLS dokaz |
| P1 — M06 route test | Dodati jedan integracioni test koji enumeriše sve M06 finansijske i pisane rute (ledger, budget/revision, reverse, manual cost, BOQ, aneksi, faze/progress, project status/close/reopen, tasks/comments, assignments/overrides). Po ruti izvršiti PM dodijeljeni/nedodijeljeni projekat, OWNER/ADMIN/ACCOUNTANT prema permissionu, druga firma i anoniman zahtjev; zabilježiti status/error code i nuspojavu odbijanja | Test kod i stvarni rezultat po CI artefaktu; `NOT_IMPLEMENTED` dok test ne postoji i ne prođe | Matrica je specifikacija, ne test rezultat |
| P2 — dodatni scope testovi | Testirati budžet POST i storno, te pozitivne scope kontrole ručnog troška, taskova i dodjela; pokriti COMPANY tek nakon vlasničke odluke | Integracioni slučajevi i odgovor API-ja po ulozi | Ne zaključivati runtime zaštitu iz statičkog koda |
| P3 — regresija | ACCOUNTANT može čitati, ne može knjižiti ručni trošak; OWNER/ADMIN postojeći tokovi; scope odbija se bez upisa ili revizije | Prošireni regresioni slučajevi | Read scope odvojen od write dozvole |
| P4 — iznosi | Nakon odluke, testirati WORKDAY red/zbir, posted trošak, budžet/maržu/EAC, export i UI za svaku dozvoljenu ulogu | Testovi sa očekivanim prikazom/skrivanjem | Prije odluke ne mijenjati `amount` payload |
| P5 — šira verifikacija | Pokrenuti relevantne integration/unit testove i propisane lint/typecheck/build; zabilježiti komande i ishode | CI ili lokalni dokaz, verzija okruženja | Audit-lint i diff-check nisu testovi logike |
| P6 — pilot | Nakon koda/testova, testirati ograničen PM `PROJECTS` račun preko URL-a, exporta i direktnih poziva | Odobren pilot zapis | Zahtijeva vlasničko odobrenje |

## Dokazni zapis

Za svaki korak zabilježiti datum, commit SHA, fajl/test ili komandu, izlaz, ulogu/podatke i nepoznanice. Trenutno su završeni samo statički pregledi i audit dokumenti. Testovi, RLS/DB probe, build, deploy i pilot nisu pokrenuti.
