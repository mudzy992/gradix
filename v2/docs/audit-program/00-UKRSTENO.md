# 00 — Ukršteni pregled modula 1–12

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Pregledani ref:** `e7a37910a9c0a651d3d77a059592d755330b399c`. **Namjena:** G1 vlasnički pregled granica, S0/S1 i predloženog redoslijeda; ovo nije odobrenje za kodiranje.

**Dokazni status:** G1 pregled je bio statički; M05 CI dokaz je naveden uz F001/F002.
**M09 D-047:** [CI 49100402217 attempt 2](https://github.com/mudzy992/gradix/actions/runs/49100402217/attempts/2) prošao je P1 DB + P5 E2E; [report-flow 49100402232](https://github.com/mudzy992/gradix/actions/runs/49100402232) prošao. Ovo ne zatvara ostale M09 nalaze.
Za druge module, deploy, pilot i staging pregled vlasnika nema novog dokaza. Poslovni kod nije mijenjan u ovom ukrštenom pregledu.

## Registar vlasnik → potrošači → mehanizam

| Vlasnik podataka | Potrošači | FK / ledger / notify / blokada |
|---|---|---|
| M01 identitet/role/sesije | M02–M12 | FK tenanta/članstva; RBAC i opseg se provjeravaju na svakoj API kapiji. |
| M01 prilozi | M02/M08/M10/M11 | FK priloga/entiteta + tenant/opseg + READY provjera; ACCESS audit, bez direktnog object key-a. |
| M02 obaveze/iznimke | M4/M5/M8/M10/M12 | FK subjekta; `canUseEntity()` blokada na svakoj zaštićenoj akciji; podsjetnik → `notify()`. |
| M03 workday/sync | M6/M7/M10 | FK workday/entry; idempotentno knjiženje izvora u M6 ledger; tipizirani konflikt/razrješenje. |
| M04 radnik/dodjele | M2/M3/M5/M7/M10/M11 | FK radnika/projekta + historija važenja; bez kopiranja identiteta ili spiska radnika. |
| M05 mašina/fault/fuel | M9/M11/M6/M12 | FK kvara i APPROVED blokada prije M9; kretnje/iznosi imaju jedan izvorni ledger. |
| M06 projekat/budžet/ledger | M3/M5/M7/M8/M9/M10/M11/M12 | FK projekta; jedan `cost_entries` ledger s idempotentnim izvorom; M12 samo čita. |
| M07 payroll | M6/M12 | M7 posjeduje obračun; M6 prima WORKDAY trošak; izvoz se provjerava prema ulozi. |
| M08 tender/revizija/garancija | M2/M6/M11/M12 | FK tendera/revizije; samo odobrena revizija ide u M6; podsjetnik preko M12 `notify()`. |
| M09 servis/održavanje | M5/M6/M11/M12 | FK odobrenog kvara; SERVICE_ORDER→M6 ledger jednom; dijelovi→M11 kretnja; podsjetnik `notify()`. |
| M10 dnevnik/HSE | M2/M3/M6/M12 | FK HSE_REPORT/diary/BOQ; tipizirani M3 konflikt; BOQ quantity u M6; podsjetnik preko `notify()`. |
| M11 skladište/nabavka/podizvođači | M5/M6/M8/M9/M12 | Stanje je SUM stock ledger; FK dokumenta/partnera; odobreni trošak→M6; podsjetnik→M12. |
| M12 izvještaji/obavijesti | Svi proizvođači | Proizvođači zovu `notify()` uz dedupe; M12 posjeduje delivery/outbox, dashboard je projekcija samo za čitanje. |

## Jedinstveni registar nalaza S0/S1

Sve težine su privremene, prepisane iz vlasničkih `01-AUDIT.md`; tabela sadrži S0/S1, a S2 su izostavljeni. Privremene M05 i M09 S3 napomene navedene su odvojeno ispod tabele. Ujednačeno: prava uloga šira od specifikacije ostaju S1 (M09-F004, M10-F005); zaobilaženje odobrenja alternativnom rutom je S0 (M05-F001, M05-F002, M08-F002, M08-F003, M09-F003), kao i pogrešno knjiženje stvarnog iznosa (M09-F001, M09-F002).

Predloženi redoslijed: `P1` zatvoriti opseg/uloge/odobrenje/ledger kapije; `P2` popraviti zajednički identitet, blokade i izvorni lifecycle; `P3` domenske obračune i upisne putanje; `P4` KPI/PDF/UI projekcije tek nakon izvora.

| ID | Težina | Modul | Kratak opis | Redoslijed |
|---|---|---|---|---|
| 01-F001 | S1 | M01 | Platform servis koristi administratorski DB principal umjesto runtime naloga s najmanjim potrebnim ovlastima. | P1 |
| 01-F002 | S1 | M01 | Ulazni podaci onboarding UI-ja ne odgovaraju ugovoru ni tipu odgovora. | P2 |
| 01-F003 | S1 | M01 | Platform login izdaje sesiju prije obaveznog TOTP-a. | P1 |
| 01-F004 | S1 | M01 | Passkey tenant login zaobilazi TOTP kapiju. | P1 |
| 02-F001 | S1 | M02 | Naslijeđena iznimka bez odobrenja može zaobići mašinsku blokadu. | P1 |
| 02-F002 | S1 | M02 | Dodjela i predaja tendera ne koriste zajedničku kapiju za blokade. | P1 |
| 02-F003 | S1 | M02 | Opći tok pregleda i osjetljivog priloga nije proveden. | P2 |
| 02-F004 | S1 | M02 | ACCESS audit i purge priloga ne prate ugovor. | P2 |
| 02-F006 | S1 | M02 | Grupna obnova i uvoz dopuštaju djelimičnu primjenu. | P2 |
| M03-F001 | S0 | M03 | Sedmično čitanje/odluka nema istu kapiju uloga∩opseg kao pregled. | P1 |
| M03-F002 | S1 | M03 | Grupna potvrda može prihvatiti DRAFT dan uz drugačiju provjeru prije upisa. | P2 |
| M03-F003 | S1 | M03 | Timer pause/finish može zatvoriti OPEN segment starog dana. | P2 |
| M03-F004 | S1 | M03 | Klijentsko vrijeme prolazi bez propisane ±5 min provjere. | P3 |
| M03-F005 | S1 | M03 | Upozorenje dodjele i sync flag ne prate izabrani projekat/model čitanja. | P3 |
| M03-F006 | S1 | M03 | Sedmičnoj odluci nedostaju snimak/historija; lock može ostaviti SUBMITTED dan. | P2 |
| M03-F007 | S1 | M03 | Model čitanja ne dijeli intervale na ponoći/granici sedmice. | P3 |
| M03-F008 | S1 | M03 | Greška preklapanja u bazi vraća se kao generički INTERNAL. | P3 |
| M03-F009 | S1 | M03 | Sync konflikt nema tipizirani M3 entity i razrješenje. | P2 |
| M03-F012 | S1 | M03 | Timer pause/finish retry nema trajni zapis za idempotentnost. | P2 |
| M03-F013 | S1 | M03 | setDayKind mijenja završeni WORK bez vezane cost correction. | P2 |
| M03-F015 | S1 | M03 | Dnevni/sedmični zbir broji BREAK kao WORK. | P3 |
| M04-F001 | S1 | M04 | Lista radnika ne primjenjuje opseg aktera/sesije. | P1 |
| M04-F004 | S1 | M04 | Grupna izmjena radnika dopušta djelimičan uspjeh mimo specifikacije. | P2 |
| M04-F005 | S1 | M04 | Pri isključenju radnika izmjena dodjele može pasti na DB guardu. | P2 |
| M04-F006 | S1 | M04 | Putanja `keepUserAccount` ne opoziva članstvo/sesije. | P1 |
| M04-F007 | S1 | M04 | Čišćenje priloga nema rezervni slučaj za deaktiviranog radnika ni fizičko brisanje. | P2 |
| M04-F009 | S1 | M04 | Obaveze/uvoz radnika ne izvode odgovornog korisnika nadzornika. | P2 |
| M05-F001 | S0 | M05 | `revise` kvara može direktno odobriti kvar iznad praga. [CI 48992844071] — dokazano u CI-ju, čeka vlasnički pregled. | P1 |
| M05-F002 | S0 | M05 | M9 nalog može nastati iz OPEN kvara mimo approval toka. [CI 48992844071] — dokazano u CI-ju, čeka vlasnički pregled. | P1 |
| M05-F003 | S1 | M05 | Kvar ispod praga ostaje OPEN umjesto automatskog APPROVED. | P2 |
| M06-F001 | S0 | M06 | PM PROJECTS opseg se zaobilazi na finansijskom read/budget/storno putu. | P1 |
| M07-F001 | S1 | M07 | Prva djelimična WEEKLY sedmica resetuje mjesečni obračunski zbir. | P3 |
| M08-F001 | S0 | M08 | BOQ GET vraća ACCOUNTANT-u internu kalkulaciju/trošak. | P1 |
| M08-F002 | S0 | M08 | Tender se može predati bez odobrenja važeće revizije. | P1 |
| M08-F003 | S0 | M08 | PM PATCH cijene zaobilazi reviziju i price.approve. | P1 |
| M08-F004 | S1 | M08 | Neuspješan PATCH statusa ipak može sačuvati ranija polja. | P2 |
| M09-F001 | S0 | M09 | Stvarni trošak nula u M6 ledgeru se zamijeni procjenom. | P1 |
| M09-F002 | S0 | M09 | Nevažeći/negativni predračun se snimi kao nula bez approvala. | P1 |
| M09-F003 | S0 | M09 | PATCH procjene ostavlja zastarjeli OPEN approval koji otključava početak rada. | P1 |
| M09-F004 | S1 | M09 | Prava uloga za service/stock akcije šira su od specifikacije. | P1 |
| M09-F005 | S1 | M09 | POSTED stvarni troškovi servisa ne ažuriraju mjesečnu SERVICE komponentu. | P3 |
| M09-F006 | S1 | M09 | HOURS i KM planovi porede isto generičko brojilo. | P3 |
| M09-F007 | S1 | M09 | DONE preventivni nalog ne pomjera naredni plan. | P3 |
| M09-F008 | S1 | M09 | Pouzdanost/satnica/ledger datum ignoriše firmni timezone. | P3 |
| M10-F001 | S1 | M10 | Konflikt dnevnika nema tipizirani entity, M10 razrješenje ni obostranu obavijest. | P2 |
| M10-F002 | S1 | M10 | Prilog dnevnika/inspekcije nema puni registar/preuzimanje. | P2 |
| M10-F003 | S1 | M10 | PDF nema umanjene fotografije, kvarove i zastoje. | P4 |
| M10-F004 | S1 | M10 | HSE_REPORT attachment policy se ne slaže sa M2 review gateom. | P2 |
| M10-F005 | S1 | M10 | Dodijeljena prava za HSE/dnevnik odstupaju od specifikacije. | P1 |
| M10-F006 | S1 | M10 | authority_reported_at nema write/audit putanju. | P2 |
| M10-F007 | S1 | M10 | HSE mjere/zabrana se otkazuju/podižu bez audit zapisa. | P2 |
| M10-F008 | S1 | M10 | HSE KPI koristi DONE-only imenilac umjesto ukupnih mjera. | P4 |
| M10-F009 | S1 | M10 | HAUL količina prima proizvoljan unos bez `haulId` reference. | P2 |
| M10-F010 | S1 | M10 | Brisanje bez tombstone/version dopušta da zastarjeli sync vrati podatak. | P2 |
| M11-F001 | S1 | M11 | Warehouse API ne provodi PROJECTS opseg. | P1 |
| M11-F002 | S1 | M11 | ACCOUNTANT vidi stock unit-cost podatke mimo definisanog prava. | P1 |
| M12-F001 | S1 | M12 | `risky-projects` vraća KPI/iznose nedodijeljenih projekata. | P1 |

## Privremene M05 napomene S3 (izvan tabele)

- S3, privremeno: DB guard dopušta direktni `APPROVED` kad je procjena `NULL` (`v2/packages/db/migrations/20261127140000_m05_f001_f002_guards/migration.sql:29`). Bez popravke u ovom radu.
- S3, privremeno: velika popravka može se razdijeliti u više kvarova ispod praga; prag se provjerava po kvaru (`v2/apps/web/src/server/machine-fault-approval.ts:13-18`). Bez popravke u ovom radu.

## Privremene M09 napomene S3 (izvan tabele)

- S3, privremeno: migracija odvaja procjenu od stvarnog vanjskog troška za nove fault naloge; postojeći `service_orders` redovi nemaju backfill, pa raniji `external_cost_cents` ostaje nepromijenjen. Bez data-fix migracije u D-047.
- S3, privremeno (P4): datum knjiženja troška koristi UTC datum iz `closed_at::text` (`v2/apps/web/src/server/service-order-transaction.ts:214`), ne datum firmne zone. Bez popravke u D-047.

## Top 10 međumodulskih rizika

1. PROJECTS/finansijski opseg može otkriti ili mijenjati tuđe projektne podatke — M06-F001, M08-F001, M11-F001, M11-F002, M12-F001.
2. Odobrenje se zaobilazi drugom rutom od kvara do tendera/servisa — M05-F001, M05-F002, M08-F002, M08-F003, M09-F003.
3. Nula stvarnog troška ili nevažeća procjena daje pogrešan M6 ledger iznos — M09-F001, M09-F002.
4. TOTP nije obavezna kapija za platform/passkey prijavu — 01-F003, 01-F004.
5. Obaveza/istek ne blokira sve zaštićene dodjele/predaje tendera — 02-F001, 02-F002.
6. Sedmično čitanje/odluka M3 i grupna potvrda mogu kršiti opseg/spremnost — M03-F001, M03-F002, M03-F006.
7. Isključenje radnika može ostaviti članstvo/sesije ili nezatvorene dodjele — M04-F005, M04-F006.
8. Prilogu mogu nedostajati ACCESS/brisanje/registar i pravni dokaz — 02-F004, M04-F007, M10-F002.
9. Offline brisanje/retry i tipizirani konflikt mogu izgubiti ili vratiti podatak — M03-F009, M03-F012, M10-F001, M10-F010.
10. Datum, period ili WORK/BREAK pogrešno mijenja obračun/servis/HSE rezultat — M03-F007, M03-F015, M07-F001, M09-F008, M10-F006.

## Etapa B i G1

**Etapa B:** tokom implementacije zamijeniti svaki `path:line` anker naslovom odgovarajućeg `it()` bloka. Anker ili `COVERED` ne znači da je test pokrenut/prošao.

**Sljedeće:** vlasnički pregled ovog registra i detaljnih odluka; bez vlasničke fraze `KREĆEMO U KODIRANJE: N` nema promjene poslovnog koda.

Detaljni cross-module konflikti, otvorene odluke i fazni plan iz ranijeg pregleda sačuvani su u [00-UKRSTENO-DODATAK.md](00-UKRSTENO-DODATAK.md); modul-vlasnički dokazi su u odgovarajućim `01-AUDIT.md` i `04-MATRICA.md`.
