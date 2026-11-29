# M05 — Mehanizacija: audit toka odobrenja kvara

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**Normativno:** [specifikacija 05](../../specs/05-mehanizacija.md) §1.6.23–25, `ODLUKE.md` (D-040). Ovaj pregled pokriva prag, odobrenje kvara i vezu sa servisnim nalogom; ostale M5 površine nisu revidirane ovim izvještajem.

## Opseg i dokazni standard

Pregledani su M5 fault create/revise/approve API i servisi, dozvole, pozivi za kreiranje/sync kvara, trigger za servisni nalog, relevantne migracije i postojeći testni ankeri. Za granicu M9 pregledan je samo poziv za kreiranje servisnog naloga i njegov testni anker; M9 nije auditiran kao modul.

Ovo je statički pregled. Testovi, lint/build aplikacije, DB/preflight, deploy i pilot nisu pokrenuti; prisustvo testnog bloka ne dokazuje da prolazi. Nalazi su privremeni dok ih ne potvrde ciljane provjere.

## Planirano naspram postojećeg

- Spec 05 §1.6.23–25 traži tok `OPEN → WAITING_APPROVAL → APPROVED → IN_PROGRESS → DONE`, prag firme, odmah `APPROVED` ispod praga i servisni nalog poslije `APPROVED`.
- `initialFaultStatus()` za iznos ispod praga vraća `OPEN`, a na/iznad praga `WAITING_APPROVAL`; create i sync pozivaoci koriste tu funkciju. Postojeći test za create ispod praga očekuje `OPEN`, suprotno tekstu specifikacije.
- `machines.fault.revise` dopušta `OWNER`, `ADMIN`, `PROJECT_MANAGER` i `MECHANIC`; servis provjerava cijenu za `IN_PROGRESS`/`DONE`, ali ne zabranjuje direktni status `APPROVED` nijednoj od ove četiri role. Status se ažurira bez promjene otvorenog `approval_requests` reda.
- `machines.fault.approve` pripada `OWNER`/`ADMIN`; approve tok traži `WAITING_APPROVAL` i otvoren zahtjev, zatim ažurira zahtjev i kvar. To je odobreni tok iz D-040.
- DB `CHECK` ograničava skup statusa i par iznos/valuta, ali ne vezuje `APPROVED` za odobreni zahtjev. Trigger otvara nalog na `APPROVED` bez provjere `approval_requests`.
- M9 `POST /api/service-orders` može primiti `origin: FAULT` i `faultId`; pregledani servis provjerava vezu mašine/projekta za ograničene opsege, ali ne status kvara. Postojeći test očekuje uspjeh za nalog vezan na kvar `OPEN`.

## Privremeni nalazi

M05-F001 | S0 privremena | Svaka rola s `machines.fault.revise`, uz pristup zapisu po scopeu, može direktno postaviti `APPROVED` iznad praga bez zatvaranja zahtjeva; trigger ipak otvara servisni nalog. | Dokaz: `v2/apps/web/src/server/machine-fault-revise.ts:43-69`; `v2/apps/web/src/server/permissions.ts:204-207`; `v2/packages/db/migrations/20261125140000_f8_1_servis_odrzavanje/migration.sql:148-195`. | Prijedlog: status odobravati samo kroz D-040 API i DB guard.

M05-F002 | S0 privremena | M9 servisni nalog vezan na kvar može se otvoriti dok je kvar `OPEN`, izvan toka odobrenja iz D-040. | Dokaz: `v2/apps/web/src/server/service-order-service.ts:191-197,253-276`; `v2/apps/web/src/server/f8-service-orders.integration.test.ts:631-648`. | Prijedlog: na M9 API/DB granici zahtijevati odobren kvar; koordinisati kroz `00-VEZE.md`.

M05-F003 | S1 privremena | Kvar ispod praga se kreira kao `OPEN`, iako spec kaže odmah `APPROVED`; zato predviđeni prelaz i automatsko otvaranje naloga nisu isti kao u specifikaciji. | Dokaz: `v2/docs/specs/05-mehanizacija.md:45-47`; `machine-fault-approval.ts:13-19`; `machine-fault-service.ts:180-204`; `r4-sync-fault.ts:77-102`; `phase4.integration.test.ts:667-692`. | Prijedlog: tražiti vlasničku odluku o toku ispod praga; ne mijenjati `revise` bez odgovora.

## Kontrole i otvorena pitanja

- Postoji poseban approve/reject API, server-side provjera OWNER/ADMIN i kontrola otvorenog zahtjeva; tenant/opseg provjerava se kroz `equipmentRecordAllowed`. To nije DB dokaz da je svako upisano `APPROVED` odobreno.
- Postojeći test pokriva odbijanje `revise → IN_PROGRESS` iz čekanja i uspješan approve; ne pokriva direktni `revise → APPROVED`, DB guard ni odbijanje M9 naloga za `OPEN` kvar. Testovi nisu pokrenuti.
- Spec 05 ne kaže da li `revise` smije postaviti `APPROVED` ispod praga; create/sync kod pritom vraća `OPEN`. Pitanje je zabilježeno u `STATE.md` bez pretpostavke.
- Spec prag opisuje riječima „iznad“ i „ispod“, a kod koristi `>=`; tačno jednak prag ostaje za potvrdu vlasnika.
- Spec 05 §1.6.25 naziva servisni nalog modulom 8, dok `INVENTAR.md` i postojeći M9 kod ga vode kao M9; granica je evidentirana u `00-VEZE.md`.

Nije mijenjan poslovni kod, specifikacija, migracija, test ili UI. Implementacija ostaje iza vlasničke fraze **`KREĆEMO U KODIRANJE: 5`**.
