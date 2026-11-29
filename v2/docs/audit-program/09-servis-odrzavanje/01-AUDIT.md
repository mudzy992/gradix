# M09 — Servis i održavanje: statički audit

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **HEAD na početku:** `d97385f`.

**Normativno:** [specifikacija 09](../../specs/09-servis-odrzavanje.md) §§1–5. M9 je vlasnik naloga, plana i osnovnih dijelova. INVENTAR dodjeljuje puno skladište M11; spec 09 §§1.3/5 navodi M10, koji je u inventaru dnevnik/HSE.

## Opseg i dokazni standard

Statički su pregledani servisni API/servisi, dozvole i scope, F8 migracija i povezane R5 tabele, UI radionice/planova/kartice mašine, worker `reminders.scan`, M6 knjiženje i postojeći testni ankeri. Nije pokrenut nijedan test, lint aplikacije, build, DB/RLS proba, deploy ni pilot; `COVERED` u matrici znači samo da test postoji. Nije mijenjan poslovni kod.

## Planirano naspram postojećeg

- Nalozi koriste `PLANNED → APPROVED → IN_PROGRESS → WAITING_PARTS → DONE/CANCELLED`, a domena odbija nedozvoljene prelaze; F8 triger bilježi događaje uz status. Web i sync završavaju nalog zajedničkom transakcijom koja računa komponente i knjiži M6 trošak (`service-maintenance.ts:34-48,74-92`; migracija `20261125140000_f8_1_servis_odrzavanje/migration.sql:257-308`; `service-order-transaction.ts:29-203`).
- Postoje red čekanja `/ured/servis`, detalj naloga, planovi, kartica mašine i minimalni `/ured/dijelovi`. Zaliha se računa iz kretnji; inventar dodjeljuje proširenje skladišta/popisa/nabavke M11 (`servis/page.tsx:21-61`; `maintenance-service.ts:177-193`; migracija F8 §4).
- M9 rute koriste `service.view`, `service.manage` i `service.approve`; M6 zapis prolazi kao jedan `SERVICE_ORDER` izvor na projekat ili samo mašinu. Tenant transakcije i F8 FORCE RLS postoje za nove servisne, planerske i skladišne tabele (`permissions.ts:217-232`; `cost-entry-service.ts:650-730`; F8 migracija:584-611).
- Spec §3 ne navodi ACCOUNTANT za `service.view`/`stock.view`, PROJECT_MANAGER za `service.manage` ni SITE_SUPERVISOR za `stock.manage`; kod ih uključuje. Spec dodjeljuje `equipment.view` za održavanje/pouzdanost, dok rute traže `service.view`: MACHINE_OPERATOR gubi taj pristup, a ACCOUNTANT dobija pristup. Namjera nije potvrđena; razlika po radnji i vidljivim podacima je u M09-F004.
- POST naloga pretvara neparsabilnu procjenu u `null`, provjerava prag kao nulu, a zatim sprema nulu. PATCH mijenja iznos, ali otvoreni zahtjev zadržava stari `amount_cents`; početak rada provjerava status zahtjeva, ne jednakost s trenutnom procjenom (M09-F002/F003).
- Zatvaranje izračuna `total_cost_cents` iz rada, dijelova i vanjskog troška. M6 knjiženje ipak koristi staru procjenu kad je stvarni zbir nula, pa poznati iznos nula postaje procjena (`service-order-transaction.ts:119-203`; `cost-entry-service.ts:705-730`; M09-F001).
- Preventivni worker i API koriste zajedničku domensku procjenu praga, ali SQL čita isto generičko brojilo i sate rada za planove HOURS i KM. Funkcija koja bi poslije servisa pomjerila plan postoji bez poziva; mjesečni `SERVICE` actuals helper takođe nema caller (`maintenance-service.ts:177-193,395-455,520-554`; `reminders-scan.ts:433-449`; `service-cost-component.ts:24-90`).
- Pouzdanost uzima `opened_at::date` i `started_at::date`; obračun satnice i `occurred_on` odsijecaju datum timestamptz-a bez zone firme. `companyToday` koristi `companies.timezone`, ali `withCompany` postavlja samo `app.company_id`; period i datum rada su zato zavisni od DB session zone (`machine-reliability-service.ts:32-53`; `service-order-transaction.ts:101-113`; `cost-entry-service.ts:684`; `project-service.ts:143-152`; `tenant.ts:31-35`).
- Kartica pažnje broji sve `PLANNED` kao čekanje odobrenja i iz datuma `planned_for` izvodi overdue, iako se planski rok može zasnivati samo na brojilu. Linkovi sa `?status=` ne ulaze u filter stranice koja čita `filter` (`service-attention.ts:47-83`; `maintenance-service.ts:395-455`; `service-attention-card.tsx:31-43`; `servis/page.tsx:21-39`; `servis-client.tsx:31-34`).
- M05→M09 granica ostaje odvojena: APPROVED kvar otvara jedan nalog, ali test koji prihvata `OPEN` kvar i postojeći M05-F002 ne kopiraju se kao nalaz M09 (`f8-service-orders.integration.test.ts:227-261,631-648`; `00-VEZE.md`).

## Privremeni nalazi

M09-F001 | S0 privremena | Ako je stvarni zbir troška nula, M6 knjiženje uzima pozitivni `amount_cents` predračun umjesto stvarnog zbira; ledger prikazuje procjenu kao nastali trošak. | Dokaz: `v2/apps/web/src/server/cost-entry-service.ts:705-730`, posebno `:712-714`; `service-order-transaction.ts:200-203`. | Prijedlog: razlikovati poznatu nulu od nepoznatog iznosa i dodati API+DB regresiju prije izmjene.

M09-F002 | S0 privremena | Nevažeći/negativni POST predračun postaje `null`, provjera praga koristi nulu, a nalog se upisuje sa `amount_cents=0` bez zahtjeva koji odgovara stvarnoj procjeni. | Dokaz: `v2/apps/web/src/server/service-order-service.ts:169-175,214-223,270-297`. | Prijedlog: odbiti neparsabilan i negativan iznos prije transakcijskog upisa; testirati da nema naloga ni odobrenja.

M09-F003 | S0 privremena | PATCH može promijeniti predračun dok zahtjev ostaje OPEN sa starim iznosom; odobrenje starog zahtjeva zatim otključava početak bez poređenja s aktuelnim predračunom. | Dokaz: `v2/apps/web/src/server/service-order-patch.ts:80-125`; `service-order-service.ts:331-344`; `service-order-actions.ts:106-155`. | Prijedlog: vezati odluku za verziju/iznos naloga; promjena predračuna mora obnoviti zahtjev i zadržati blokadu do novog odobrenja.

M09-F004 | S1 privremena | Kod i spec §3 se razilaze u pravima: dodatne role mogu čitati troškove/zalihe ili upravljati nalozima/skladištem, a `equipment.view` ruta je zamijenjena sa `service.view`. | Dokaz: `specs/09-servis-odrzavanje.md:88-103`; `permissions.ts:157-160,217-232`; rute `api/machines/[id]/maintenance/route.ts:18` i `reliability/route.ts:16`. | Prijedlog: vlasnik potvrđuje role po akciji; zatim uskladiti route/service/UI i testirati HTTP tijela i zabrane za svaku rolu.

M09-F005 | S1 privremena | Mjesečni zbir POSTED `SERVICE_ORDER` troškova nije povezan sa komponentom `SERVICE`: helper je definisan, ali pretraga stabla nalazi samo njegovu definiciju. | Dokaz: `v2/apps/web/src/server/service-cost-component.ts:24-90`; `rg -n 'syncServiceComponentFromActuals' v2` nalazi samo tu definiciju. | Prijedlog: pozvati idempotentno nakon knjiženja/storna u istoj poslovnoj granici i testirati aktualizaciju mjeseca bez prepisivanja historijskog snapshot-a.

M09-F006 | S1 privremena | HOURS/KM planovi dobijaju `GREATEST` istog generičkog očitanja i ukupnih radnih sati; čitanje nema oznaku jedinice, pa neuporedive vrijednosti mogu prerano ili prekasno otvoriti servis. | Dokaz: `maintenance-service.ts:177-193,411-422`; `reminders-scan.ts:441-449`; R5.1 migracija `20261119140000_r5_1_machine_work_logs/migration.sql:85-106`. | Prijedlog: odabrati izvor prema mašinskoj jedinici i planu; dodati odvojene HOURS/KM testove za ekran i worker.

M09-F007 | S1 privremena | Zatvaranje preventivnog naloga ne pomjera plan: `advancePlanAfterService` postoji, ali nema poziva; završna transakcija knjiži trošak i vraća rezultat. | Dokaz: `maintenance-service.ts:520-554`; `service-order-transaction.ts:200-203`; `rg -n 'advancePlanAfterService' v2/apps/web/src` nalazi samo definiciju. | Prijedlog: u završetak vezati pomak plana za stvarni datum/brojilo i testirati retry, idempotenciju i novi ciklus.

M09-F008 | S1 privremena | Datum pouzdanosti, satnice i knjiženja izvodi se iz timestamptz-a bez eksplicitnog `companies.timezone`; oko lokalne ponoći izvještaj i satnica mogu pripasti drugom poslovnom danu/mjesecu.
Dokaz: `machine-reliability-service.ts:40-53`; `service-order-transaction.ts:101-113`; `cost-entry-service.ts:684`; `tenant.ts:31-35`; poređenje `project-service.ts:143-152`.
Prijedlog: centralno pretvoriti instant u firmni datum i dodati rubne testove za dvije vremenske zone.

M09-F009 | S2 privremena | Kartica pažnje može nazvati svaki `PLANNED` nalog čekanjem odobrenja, pogrešno označiti overdue brojilskog plana kao „blizu roka“ i otvoriti listu bez statusnog filtera.
Dokaz: `service-attention.ts:47-83`; `maintenance-service.ts:395-455`; `service-attention-card.tsx:31-43`; `servis/page.tsx:21-39`; `servis-client.tsx:31-34`.
Prijedlog: koristiti stanje evaluatora i stvarni approval status, povezati parametar kartice s filterom stranice te dodati test agregata/navigacije.

## Granice i testni ankeri

- M09→M06: M9 šalje jedan `SERVICE_ORDER` zapis; projektni ledger, kategorije, storno i PROJECTS scope ostaju M6. M09-F001 je granica integracije, ne revizija M6.
- M09→M05: nalog troši odobreni fault signal; M05-F002 ostaje jedini nalaz o `OPEN` kvaru. M5 ručno brojilo i `machine_meter_readings` su međumodulski handoff za održavanje.
- M09→M04/M07: satnica mehaničara i sati rada su ulazi; njihov obračun/retencija ne proširuju ovaj audit. M09→M11: osnovni OUT/IN ledger ostaje, a više skladišta i nabavka pripadaju M11 prema INVENTARU; spec 09 §§1.3/5 kaže M10.
- M09→M12: worker podsjetnici i zajednički Pregled su prikaz/isporuka; M09 bilježi samo servisni izvor i njegov ugovor. Top-3 prikaz i zajedničko rangiranje ostaju za M12.
- Postojeći ankeri: `f8-service-orders.integration.test.ts` pokriva tokove, odobrenje, M6 mapiranje, garanciju, plan i izolaciju; `f8-service-sync.integration.test.ts` pokriva ponovljeni sync i trošak; `service-maintenance.test.ts` pokriva domenske formule. Nijedan nije pokrenut.
- Otvoreno je tumačenje statusa `CANCELLED`: §1.1 navodi otkazivanje iz svakog stanja osim `DONE`, a §3 navodi `reject`, bez zasebne cancel rute. Pitanje je zabilježeno u `STATE.md`; bez odgovora se ne predlaže novi API.
