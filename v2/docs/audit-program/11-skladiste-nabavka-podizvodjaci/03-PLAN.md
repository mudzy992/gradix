# M11 — Plan verifikacije i popravke

**Snimak:** 2026-11-27 · Izvori: [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 11](../../specs/11-skladiste-nabavka-podizvodjaci.md) §§1–5.

**Status:** statički pregled. Nema pokrenutih testova, lint-a aplikacije, builda, DB/RLS probe, deploya ni pilota. Kod se ne mijenja bez vlasnikove fraze **`KREĆEMO U KODIRANJE: 11`**.

## Etapa A — odluke i baseline

| Paket | Aktivnost | Izlaz / kapija |
|---|---|---|
| A0 — vlasnička namjera | Potvrditi PROJECTS pravilo za CENTRAL/TANK/SITE i skladišne upise; ACCOUNTANT pristup količini i jediničnoj cijeni; obaveznost računa/ugovora priloga; polja partnera i sekundarne uloge; ručni IN/OUT naspram `material_issues`. | Zabilježiti samo potvrđene odluke u `ODLUKE.md`. Do tada F001/F002 ostaju privremeni; F003–F005 ostaju gap kandidati, bez proširenja accessa/novog UI-ja. |
| A1 — baseline izvor | `origin/pilot-ready` nije dostupan; za audit je pregledan HEAD `5e993330794eabd978dbba7097f383dc2955c33c`. Prije koda utvrditi ciljnu granu/release i primijenjene F10 migracije. | Zabilježiti tačan DB ref i migration ledger; ne pretpostavljati pilot ili izmijenjenu migraciju. |
| A2 — neizmijenjeni testni baseline | Ciljano pokrenuti `f10-warehouse`, `f10-purchase-request`, `f10-subcontract-manual`, `f10-partner-roles`, `warehouse-purchase` i UI ankere. | Sačuvati komande/izlaz. Postojeći ankeri nisu prolaz dok ih test runner ne izvrši. |

## Etapa B — paketi rada po zavisnosti

| Paket | Aktivnost | Dokaz / izlaz | Kapija i rizik |
|---|---|---|---|
| P1 — scope i role | Nakon A0, dati `scope/projectIds` warehouse servisima; ograničiti SITE warehouse, kreiranje, minimum, transfer, movement i count; uskladiti `stock.view` ACCOUNTANT i cijene. Tenant/RLS ostaje nezavisna zaštita. | Test OWNER/ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, MECHANIC, ACCOUNTANT, druga firma i anoniman; `PROJECTS` p1 može, p2 ne može čitati ni pisati. Provjeriti API tijelo i side-effect. | M11-F001/F002; to su promjene pristupa. Ne birati firmni-vs-projektni scope ili accountant prava bez odluke. |
| P2 — partner master | Uskladiti contract/response, servis, `partners` UI i `partner_roles` UI za PDV, kontakt, adresu i više uloga. Očuvati primarnu ulogu i postojeće migracijske trigger-e. | API/UI test create/update/list sekundarne uloge, neaktivne primarne, validacije i tenant; dodatna uloga dostupna dobavljačkom i podizvođačkom izboru. | M11-F003; ne mijenjati `kind` semantiku niti primarnu ulogu mimo F10 trigger ugovora. |
| P3 — prilozi i evidencija | Nakon A0 integrisati invoice/contract attachment kroz M1 upload/access; potvrditi entity/project pripadnost pri kreiranju i čitanju. | Test ready/pending/tuđa firma/pogrešan projekat, download i orphan cleanup; računski/ugovorni zapis ostaje atomski. | M11-F004; M1 je vlasnik storage-a i prava. Prilog nije obavezan dok vlasnik ne potvrdi. |
| P4 — multiwarehouse UI i stanje | Nakon potvrde ručnog toka, postojeći UI povezati sa odabranim warehouse ID-jem; dodati istoriju kretnji i per-warehouse manual IN/OUT samo gdje su dozvoljeni. Očuvati postojeći `/ured/dijelovi` centralni tok. | UI/API test za central/site/tank, transfer, manual movement, minimum, count i limit/paginaciju; korisniku jasno prikazati pogrešan opseg i stanje. | M11-F005; svaka nova stranica/obrazac označiti `UI-ODOBRENJE`. Ručni OUT ne smije tiho preskočiti projektni trošak kad je riječ o utrošku. |
| P5 — approval i ledger regresija | Provjeriti snimljeni prag, stanja zahtjeva/narudžbenice, parcijalni prijem, duplicate invoice, mismatch, purchase reclassification, subcontractor gross/retention/warranty i manual-cost approval. | Ponovljeni zahtjevi ne dupliraju `stock_movements`, `approval_requests` ili `cost_entries`; M6 čuva izvor i append-only storno. | M02/M06/M09 granice; ne praviti paralelni approval, saldo ni cost ledger. |
| P6 — release gate | Poslije A0–P5 pokrenuti relevantne testove, tenant SQL/RLS probe, migration preflight, contract/OpenAPI provjere, audit lint, typecheck i build. | Tačne komande, izlazi, migration ledger i CI ref; tek onda dogovoriti pilot na OWNER/PM/SITE_SUPERVISOR/MECHANIC/ACCOUNTANT scenarijima. | Nema runtime potvrde u ovom auditu; bez dokaznog prolaza ne tvrditi da je nalaz zatvoren. |

## Migracijska pravila i ODLOŽENO

- F10 migracije i njihova primjena nisu provjerene na runtime bazi. Ako su primijenjene, ne prepravljati istorijske migracije; svaka promjena ide aditivno uz preflight, FORCE RLS, politike, grants, `privilege-matrix.tsv`, generisanu šemu i tenant-safe backfill.
- M11-F001/F002 su S1 privremeni; M11-F003/F004/F005 S2 privremeni. Njihova trijaža ne potvrđuje grešku u produkciji.
- Dashboard minimum/mismatch/odobrenja i podsjetnici pripadaju M12. M11 bilježi izvorne podatke, ne mijenja dashboard.
- Plaćanja, situacije prema naručiocu, FIFO/lotovi, e-fakture i full foreign exchange ostaju van opsega prema specu. Ne širiti ovaj plan.
- Nijedan test, build, DB/RLS probe, deploy ili pilot nije pokrenut; commit ovog plana nije dokaz poslovne ispravnosti.
