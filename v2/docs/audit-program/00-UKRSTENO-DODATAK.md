# 00 — Ukršteni pregled: dodatak

Ovaj dodatak čuva detaljni cross-module pregled, otvorene odluke i predložene faze. S0/S1 registar, vlasnički tokovi, Top 10 i G1 pravilo su u [00-UKRSTENO.md](00-UKRSTENO.md); njegove klasifikacije su privremene i taj registar je glavni izvor za G1 pregled.

---

# 00 — Ukršteni pregled modula 1–12

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Svrha:** objediniti granice, konflikte i redoslijed verifikacije iz sesije 4. Ovo nije novi audit pojedinačnih modula niti odobrenje za kodiranje.

**Dokazni status:** svi navedeni nalazi su statički i privremeni. Testovi, app lint, typecheck, build, DB/RLS probe, deploy i pilot nisu pokrenuti. `origin/pilot-ready` nije pronađen; njegov sadržaj i deploy nisu pretpostavljeni. U ovom radu nije mijenjan poslovni kod.

## Sažetak po modulu

| Modul | Trenutni auditni status | Glavna međumodulska zavisnost |
|---|---|---|
| M01 | `01-F001–F004` S1; `F005–F013` S2. Statički; detalji u [01-AUDIT](01-firme-korisnici-role-audit/01-AUDIT.md). | Identitet, membership, sesije, audit i zajednički attachment pristup su sigurnosna osnova svih web modula; D-008 dijeli M1 događaj od M12 dostave. |
| M02 | `02-F001–F010` S1/S2; S0 nije potvrđen. [01-AUDIT](02-obaveze-s-rokom/01-AUDIT.md). | Obaveze/rokovi hrane M4, M8, M10 i M12; blokade i priloge ne duplicirati u potrošačima. |
| M03 | `M03-F001` S0; `F002–F015` S1/S2. [01-AUDIT](03-radno-vrijeme-sync/01-AUDIT.md). | Workday/sync su izvor sati za M6/M7; resolver za M10/M5 mora ostati tipiziran, M3 drži zajednički lifecycle. |
| M04 | `M04-F001,F004–F007,F009` S1; `F002,F003,F008,F010–F012` S2. [01-AUDIT](04-radnici/01-AUDIT.md). | Worker identitet, historija i status hrane M2 obaveze, M5 usage, M7 payroll i M10 prisustvo. |
| M05 | `M05-F001–F002` S0; `F003` S1. [01-AUDIT](05-mehanizacija/01-AUDIT.md). | D-040 fault approval je kapija prije M9 service ordera; fuel/tank stanje se dijeli s M11 skladištem. |
| M06 | `M06-F001` S0. [01-AUDIT](06-projekti/01-AUDIT.md). | Jedini `cost_entries` ledger i budžet su cilj M5/M7/M8/M9/M10/M11 writers i izvor M12 read modela. |
| M07 | `M07-F001` S1; `F002` S2. [01-AUDIT](07-obracun-sati/01-AUDIT.md). | M3/M4 sati i satnice hrane payroll; `WORKDAY` se knjiži u M6, a izvoz reguliše D-042. |
| M08 | `M08-F001–F003` S0; `F004` S1. [01-AUDIT](08-tenderi/01-AUDIT.md). | Cijena/revizija i M6 konverzija moraju koristiti istu odobrenu vrijednost; rokovi/garancije hrane M2/M12. |
| M09 | `M09-F001–F003` S0; `F004–F008` S1; `F009` S2. [01-AUDIT](09-servis-odrzavanje/01-AUDIT.md). | Potroši M5 fault/meter, M11 stock; jedan završeni nalog piše M6 trošak, a maintenance signali idu u M12. |
| M10 | `M10-F001–F010` S1; `F011–F012` S2. [01-AUDIT](10-dnevnik-hse/01-AUDIT.md). | Dnevnik/HSE koristi M1 attachments, M2 `HSE_REPORT`, M3/M5/M6 podatke; M12 je reminder/delivery granica. |
| M11 | `M11-F001–F002` S1; `F003–F005` S2. [01-AUDIT](11-skladiste-nabavka-podizvodjaci/01-AUDIT.md). | Više skladišta proširuje M9 ledger, dijeli M5 `TANK`, a troškovi ulaze u M6 i signali u M12. |
| M12 | `M12-F001` S1; `F002–F003` S2. [01-AUDIT](12-dashboard-izvjestaji-obavjestenja/01-AUDIT.md). | Dashboard/izvještaji/reminder su downstream projekcije; ne smiju mijenjati ledger ili zamijeniti izvorne module. |

Brojevi i težine su prepisani iz trenutnih audit dokumenata; nisu runtime procjena niti potvrda da je greška iskorištena u produkciji.

## Zajednički obrasci i konflikti

| Obrazac | Ukršteni dokaz | Kapija prije implementacije |
|---|---|---|
| Finansijski opseg i iznosi | M06-F001 (PM čitanje, budžet i storno); M12-F001 (rizični KPI bez `PROJECTS`); M11-F002 i M08-F001 (računovođin pristup cijeni/iznosima); M07-F002 (export payload). | Razriješiti D-041/D-043/D-042 i M9/M11 role ugovor; testirati response body, list/detail i write denial po stvarnoj roli i projektu. DB tenant RLS nije projektni scope. |
| Approval status i potrošač | D-040/M05-F001/F002: `revise` i M9 nalog ne smiju zaobići fault approval. M08-F001–F003: tender predaja, promjena cijene i M6 konverzija moraju biti vezani za istu odobrenu reviziju. M09-F001–F003: stvarni/negativni/stari procijenjeni trošak utiče na M6 ledger. | Prvo dokazati crveni baseline i transakcijske side-effecte; zatim ispraviti izvorni status i downstream writer u koordinisanim API+DB testovima. |
| Jedini ledger i poslovni datum | M3/M7 trošak rada, M5 mašinski/fuel trošak, M8 konverzija, M9 service order, M10 BOQ i M11 nabavka/situacije upisuju ili referenciraju M6. M09-F001–F003 su direktna novčana opasnost; M09-F008 i M07-F001 mogu mijenjati datum/period. | M6 ostaje vlasnik ledger/storno; svaka izvorna transakcija mora biti idempotentna, sa tačnim datumom firme i bez duplog ili procijenjenog iznosa. M12 samo čita iste brojeve. |
| Workday → payroll → project cost | D-039 ostavlja paid-break obračun u M6, a inventar payroll/pay-correction u M7. M03-F013/F015 utiču na correction/WORK-vs-BREAK; M07-F001 na sedmični prijelaz mjeseca; M06-F001 na projektni scope. | Uskladiti vlasništvo M3/M6/M7 i čuvati izvorni satni zapis, payroll izračun i project-ledger correction kao odvojene tragove. |
| Attachment i pravni dokaz | M1 je zajednički storage/access; M2-F004/F005, M10-F002/F004, M11-F004 i M8 tender dokumenti koriste ga kroz različite entitete. | Ne prihvatati ID kao dokaz pripadnosti. Potvrditi entity/tenant/scope, lifecycle, review i ACCESS audit; M10 `HSE_REPORT.requires_attachment` mora se uskladiti s M2/specom prije zakonskog gate-a. |
| Skladište, kvar i gorivo | M9 owns original SUM `stock_movements`; M11 dodaje warehouses/counts, a `TANK` dijeli F5 `fuel_tanks`/`fuel_entries`. M05-F001/F002 blokiraju odobrenje kvara prije M9 naloga. | Jedan stock/fuel izvor, potvrđena SITE/CENTRAL/TANK scope pravila i atomarni transfer/count; nema paralelnog salda ni M9 naloga za neodobren kvar. |
| Obaveze, HSE/tender i obavještenja | M2 obaveze su source; M8 tender checklist/garancije i M10 HSE mjere su drugi izvori. M12-F003: pregledani `reminders.scan` čita obaveze/održavanje, ne HSE mjere/tender checklist garancije. M2-F008 direktni notification writer se sukobljava s `notify()` invariantom i D-008. | Zatvoriti scheduler→query→recipient→`notify()`→delivery/retry, dedupe i resolution za svaki potvrđeni izvor. Registracija worker posla nije dokaz produkcijske dostave. |
| Partner uloge | M11 `partner_roles` konzumiraju tenderi M8 i servis/nabavka; M08 partner aktivnost/kind provjere nisu potpuno jednake kroz create/PATCH. | Primarna `kind` i dodatne role su odvojene; potvrditi CLIENT/VENDOR/SUBCONTRACTOR ugovor prije promjene M8/M11 formi. |

Detaljnije veze i putanje su u [`00-VEZE.md`](00-VEZE.md); pojedinačni scope/finding opisi ostaju u vlasničkom `01-AUDIT.md` i `04-MATRICA.md`, ne kopiraju se kao novi nalazi u susjedne module.

## Nerazriješene odluke koje mijenjaju pristup, novac ili obavezu

- **D-041/D-043 (M06):** PM finansijski `COMPANY` pregled i `WORKDAY` iznosi su otvoreni; D-043 dopušta samo određeni POST za PM `PROJECTS`, ne rješava sve read/write/storno putanje.
- **D-042 (M07):** puni izvoz s iznosima pripada OWNER/ADMIN/ACCOUNTANT; PM/SITE mogu izvoziti sate bez iznosa/satnica. M07-F002 pokazuje da se trenutni payload ne razdvaja po roli.
- **D-040 (M05/M09):** `APPROVED` fault je preduslov service ordera; ne dozvoliti `revise` ili direktnom create-u da postane prečica.
- **M08/M09 cijene:** vlasnički approval trenutne tender revizije, predračun/nalog i actual-cost nula moraju biti definisani prije novčane promjene.
- **M10/M02:** obaveznost priloga za `HSE_REPORT`, authority report datum, HSE role i compliance KPI imenilac nisu potvrđeni u runtime-u.
- **M11:** SITE naspram CENTRAL/TANK project scope, ACCOUNTANT `stock.view`/jedinična cijena, partner polja/uloge, M1 prilog i ručni multi-warehouse IN/OUT ostaju otvoreni.
- **M12:** PM/ACCOUNTANT scope za `risky-projects`, firmni ili projektni `expiring_guarantees` i kompletni HSE/tender reminder call graph ostaju otvoreni.
- **UI:** D-001 je preferencija za Pregled, nije odobrenje izmjene `/pregled`; novi vizuelni obrazac traži `UI-ODOBRENJE`.

Nepoznate namjere su zabilježene; ne zaključivati ih iz koda ili testnog ankera. Prema TASK-CARD-u ne pitati vlasnika dok otvoreno pitanje može ostati u `STATE.md`; za promjenu pristupa, novca ili zakonske obaveze odgovor se traži prije te konkretne implementacije.

## Predloženi redoslijed realizacije i dokazivanja

| Faza | Redoslijed | Zatvaranje faze |
|---|---|---|
| G0 — baseline | Potvrditi ciljnu granu/release, migration ledger, RLS/grants i worker raspored; `pilot-ready` ostaje nepotvrđen. | Tačan ref i izolovana testna baza; bez produkcijskog zaključka. |
| G1 — vlasničke odluke | Razriješiti gornje role/scope/approval/retention/podatke i zapisati ID-jeve u `ODLUKE.md`. | Nema promjene koda bez potrebne odluke i fraze **`KREĆEMO U KODIRANJE: <modul>`**. |
| P1 — S0 status/scope kapije | U testovima prvo pokriti M03-F001, M05-F001/F002→M09 handoff, M06-F001, M08-F001–F003→M6 konverziju i M09-F001–F003 ledger/approval. | API+DB bez side-effecta pri odbijanju; dopušten slučaj ostavlja jedan tačan izvorni/ledger red. |
| P2 — shared data/access | M1/M2 session/attachment/approval granice; M3/M4 worker/sync reference; M5/M6/M7 opseg i satni/finansijski podaci. | Tenant i `PROJECTS` testovi odvojeni; update/revoke ne širi staru dozvolu ili snapshot. |
| P3 — domain writers | M8/M9/M10/M11 transakcije i veze: tender revizija, service actuals, HSE dokaz, stock/fuel i nabavni/ručni trošak. | Izvor, historija, idempotency, audit i rollback provjereni; susjedni owner testira svoj ugovor. |
| P4 — projections/delivery | Nakon izvora, M12 dashboard/count/list, reports/jobs/export i podsjetnici; zatim UI/E2E po roli. | Projekcijski brojevi jednaki izvorima; revoked scope ne može preuzeti stari fajl; recipient/dedupe provjereni. |
| P5 — release | Pokrenuti ciljane integration/domain/UI testove, tenant SQL i DB/RLS probes, migration preflight, audit lint, typecheck, build i CI. Onda tek pilot. | Sačuvati komande, ishode, SHA/DB ref i pilot nalaze. Ni `COVERED` ni lint ne znače test prolaz. |

Redoslijed je zavisan od izvora: ispraviti status/prava u vlasničkom modulu prije potrošača, a ledger/reference testirati prije dashboarda i izvještaja. Ne miješati M05/M06/M08/M09 nalaze niti zatvarati ih kroz drugi modul.

## Granica i naredni rad

M1–M12 dokumenti i ukrštene veze su statički artefakti. G1 nije odobren samim pisanjem ovog fajla; kodiranje ostaje zabranjeno bez vlasnikove odluke i tačne fraze po modulu. M06-089–091, M09-068 i M10-109 sada bilježe međumodulske testne ugovore; samo M06-090/091 imaju postojeće testne ankere. Nijedan test nije pokrenut.
