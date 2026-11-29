# M06 — Plan verifikacije finansijskog opsega

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), `ODLUKE.md` D-041, specifikacija 06 §3.

**Status:** plan audita i verifikacije, nije odobrenje poslovnih izmjena. Kodiranje ostaje iza **`KREĆEMO U KODIRANJE: 6`**.

| Faza | Aktivnost | Dokaz/izlaz | Kapija |
|---|---|---|---|
| P0 — vlasničke odluke | Odlučiti PM `COMPANY` scope i PM vidljivost pojedinačnog/agregatnog `WORKDAY` iznosa | Dopunjena `ODLUKE.md`; verzija i vlasnik odluke | Bez odgovora nema promjene API ugovora |
| P1 — statička provjera | Završeno za pregledane GET rute: guard/servis ne provode scope; F5 migracija ima tenant-only `FORCE RLS`, ne PROJECTS politiku | Matrica mapira rute i RLS; primijenjena DB konfiguracija ostaje neprovjerena | Statička migracija nije runtime RLS dokaz |
| P2 — ciljni testovi | Dodati/odobriti API integracione testove: PROJECTS dodijeljen/nepovezan projekat na costs, budget, boq, profitability; COMPANY po odluci; druga firma; anoniman i nedozvoljena rola | Test kod i rezultat po CI artefaktu | Test se ne prijavljuje kao izvršen bez stvarnog pokretanja |
| P3 — regresija | Provjeriti ručni trošak: ACCOUNTANT može čitati, ne može knjižiti; projekat van scope odbija se; OWNER/ADMIN postojeći tokovi ostaju | Prošireni regressioni slučajevi | Odvojiti read scope od write autorizacije |
| P4 — iznosi | Nakon odluke, testirati red `WORKDAY`, ukupni posted trošak, budžet/maržu/EAC, export i UI za svaku dozvoljenu rolu | Testovi sa iznosom i očekivanim skrivanjem/prikazom | Prije odluke ne mijenjati `amount` payload |
| P5 — šira verifikacija | Pokrenuti relevantne integracione/unit testove i propisane lint/typecheck/build; zabilježiti komande i ishode | CI ili lokalni dokaz, puna verzija okruženja | Audit-lint i diff-check nisu testovi poslovne logike |
| P6 — pilot | Nakon koda i testova, testirati ograničen račun za PM sa `PROJECTS` i potvrditi nema curenja preko URL-a, exporta i direktnih poziva | Odobren pilot zapis | Zahtijeva vlasničko odobrenje |

## Dokazni zapis

Za svaki korak zabilježiti: datum, commit SHA, tačan fajl/test ili komandu, stvarni izlaz, scope uloge/podataka i preostale nepoznanice. Trenutno su samo statički pregledi i audit dokumenti završeni. Testovi, RLS/DB probe, build, deploy i pilot nisu pokrenuti.
