# M11 — Skladište, nabavka, partneri i podizvođači: statički audit

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **HEAD:** `5e993330794eabd978dbba7097f383dc2955c33c`.

**Normativno:** [specifikacija 11](../../specs/11-skladiste-nabavka-podizvodjaci.md) §§1–5. Spec je označen ZAKLJUČANO (2026-11-23). `origin/pilot-ready` nije pronađen; ne pretpostavljam sadržaj niti deploy te grane. Baseline je pregledani HEAD, ne nezavisno potvrđena produkcijska verzija.

## Opseg i dokazni standard

Statički su pregledani M11 API, servisi, dozvole, forme, relevantne migracije i tenant RLS/grants, testni ankeri te granice prema M1/M2/M5/M6/M9/M12. Moduli 1–10 nisu ponovo auditirani. Testovi, lint aplikacije, build, DB/RLS probe, deploy i pilot nisu pokrenuti; prisutnost testa nije dokaz prolaza. Poslovni kod nije mijenjan.

## Planirano naspram postojećeg

- M11 nije odsutan: postoje migracije, API i ekrani za skladište, nabavku, partnere i podizvođače; servisi proizvode kretanje zaliha i centralne `cost_entries`. To ne potvrđuje da su migracije primijenjene ili da je tok spreman za pilot.
- Zaliha se računa iz `stock_movements`; transfer piše upareni `OUT`/`IN`, a kratka brava štiti transfer/popise. Cisterne su `TANK` skladišta vezana za `fuel_tanks`; bez paralelnog brojača. Minimum je upozorenje, a popis primjenjuje potpisanu razliku (`warehouse-service.ts:11-18,69-88,111-165`; `stock-count-service.ts:60-104`).
- Zahtjev nabavke snima prag pri predaji; iznad praga traži OWNER/ADMIN, na pragu PM može odlučiti. Narudžbenica traži odobren zahtjev; prijem može biti djelimičan ili hitan uz napomenu; račun provjerava duplikat/neslaganje, a odobrenje knjiži trošak i razgraničenja (`purchase-request-service.ts:94-120`; `purchase-order-service.ts:61-82,94-106`; `goods-receipt-service.ts:13-39`; `purchase-invoice-service.ts:62-92,114-138`).
- Izlaz materijala i prijem bez narudžbenice provode projektni opseg i provjeru SITE skladišta. Računi, podizvođački ugovori/situacije i pending ručni troškovi također filtriraju `PROJECTS` opseg; odobrena situacija knjiži bruto iznos, a prekoračenje je upozorenje (`material-issue-service.ts:16-20,36-47`; `phase-10b-list-service.ts:7-49`; `subcontract-statement-service.ts:15-22,61-82`; `manual-cost-approval-service.ts:11-37`).
- Partneri su tenant-scoped i primarna uloga se sinhronizuje DB triggerom; dodatne uloge imaju poseban API i audit (`20261127100000_f10_partner_roles/migration.sql:34-79`; `partner-role-service.ts:17-63`). Katalog je firm-wide; bez speca koji traži projektnu filtraciju ne tretiram to kao propust.
- Razlika u pristupu: M11 nabavni/podizvođački tokovi koriste `canUsePurchaseProject`, ali skladišni `ServiceActor` nema `scope`/`projectIds`. Čitanje, brojanje i kretnje skladišta provode firmu i rolu, ne projektni opseg (`warehouse-service.ts:27-34,39-51,69-88`; `stock-service.ts:70-106,232-266`; `stock-count-service.ts:12-45`).
- `stock.view` u kodu uključuje ACCOUNTANT, dok M11 §3 nabraja samo OWNER/ADMIN/PM/SITE_SUPERVISOR/MECHANIC. Lista artikala i kretnji uz količinu vraća i jedinični trošak; komentar u `permissions.ts` kaže da je računovodstvu ta vrijednost namjerno potrebna (`permissions.ts:228-232`; `stock-service.ts:94-103,247-264`). Namjera je neusklađena, ne potvrđena.
- M1 attachment ID-ovi postoje na računima, ugovorima i ručnim troškovima, ali M11 forme za dobavljački račun i ugovor ne nude upload niti šalju attachment ID. Partner migracija dodaje PDV/adresu/kontakt/telefon/email, ali partner servis/odgovor/forma izlažu samo šifru, naziv, primarnu vrstu, napomenu i aktivnost (`schemas.ts:5262-5268`; `purchase-forms.tsx:69-83`; `subcontract-forms.tsx:11-24`; `partner-service.ts:13-45`; `partners-client.tsx:31-65,104-147`).
- `/ured/dijelovi` pokriva artikle i ručne kretnje CENTRAL skladišta; podrazumijevani `recordStockMovement` bira CENTRAL. Nova `/ured/skladiste` prikazuje stanje po skladištu, transfer i popise, ali ne prikazuje istoriju kretnji niti nudi ručni IN/OUT za odabrano skladište (`stock-service.ts:13-23,288-301`; `dijelovi-client.tsx:75-106,216-286`; `warehouse-client.tsx:27-36,81-110`).

## Privremeni nalazi

M11-F001 | S1 privremena | Skladišni API ne provodi `PROJECTS` opseg; sesija može čitati ili mijenjati SITE skladište van dodjele. Skladišne rute servisima prosljeđuju samo firmu i role. | Dokaz: `api/warehouses/route.ts:10-14`; `warehouse-service.ts:27-51,69-88,111-165`; `stock-count-service.ts:12-45`. | Prijedlog: potvrditi CENTRAL/TANK naspram SITE pravilo, dodati scope provjeru i testirati read/write denial van dodjele.

M11-F002 | S1 privremena | `stock.view` kodom daje ACCOUNTANT-u pristup mimo liste u M11 §3, a stock API vraća `last_unit_cost_amount` i `unit_cost_amount`. M9 §3 također izostavlja ACCOUNTANT-a; komentar u dozvolama tvrdi suprotnu namjeru. | Dokaz: spec 11:108; spec 09:102; `permissions.ts:228-232`; `stock-service.ts:94-103,247-264`. | Prijedlog: potvrditi ulogu i granicu cijene; nakon odluke uskladiti permission, rute/UI i testove za cijenu i količinu.

M11-F003 | S2 privremena | Partner UI/API ne izlaže PDV/adresu/kontakt iz migracije niti uređuje dodatne `partner_roles`; forma mijenja samo primarnu `kind`. | Dokaz: spec 11:71-80,117-120; migracija `f10_partner_roles:7-36`; `machine-fault-types.ts:72-87`; `partners-client.tsx:31-65,104-147`; role API `partners/[id]/roles/route.ts:12-47`. | Prijedlog: dopuniti postojeći ugovor i ekran nakon potvrde polja/uloga.

M11-F004 | S2 privremena | Web forme za račun i ugovor ne šalju priloge; polja postoje u ugovoru, ali spec ne kaže da su obavezna. | Dokaz: spec 11:26,44; `schemas.ts:5262-5268`; `purchase-forms.tsx:69-83`; `subcontract-forms.tsx:11-24`. | Prijedlog: potvrditi obaveznost i M1 upload/scope tok prije povezivanja priloga.

M11-F005 | S2 privremena | M11 skladišni ekran nema istoriju kretnji ni ručni IN/OUT za odabrano skladište; postojeći ekran radi nad CENTRAL. | Dokaz: spec 11:117-118; `warehouse-client.tsx:27-36,81-110`; `dijelovi-client.tsx:75-106,216-286`. | Prijedlog: odrediti ručni tok za više skladišta; UI-ODOBRENJE ako postojeće komponente nisu dovoljne.

## Testni ankeri i granice

- Skladište: `f10-warehouse.integration.test.ts`, `warehouse-purchase.test.ts`, `warehouse-client.test.tsx`; pokrivaju SUM/transfer, minimum, popis, TANK, dio tenant/role deniala i osnovni ekran. Nisu pokrenuti; nema ciljanog testa PROJECTS opsega za warehouse/balance/movement/count.
- Nabavka: `f10-purchase-request.integration.test.ts`, `f10-subcontract-manual.integration.test.ts`, `f10-partner-roles.integration.test.ts`, UI testovi `purchase-client`, `purchase-forms`, `subcontract-client`. Ankeri pokrivaju prag, parcijalni prijem, mismatch/duplikat, ledger, aneks, dodatne uloge i ručni trošak; ne dokazuju runtime prolaz ni namjeru role.
- M11→M06: računi, izlaz materijala, situacije i ručni troškovi su izvori centralnog `cost_entries`; M06 ostaje vlasnik ledgera, storna i projektnog finansijskog read modela.
- M11→M09/M05: M11 proširuje M9 `stock_movements` na skladišta/popise; `TANK` dijeli fizičku zalihu s M5 `fuel_entries`. Ne uvoditi paralelni saldo.
- M11→M02/M01: prag koristi postojeći `approval_requests`; prilozi koriste zajednički M1 attachment servis, ne paralelni upload/store.
- M11→M12: M11 proizvodi signale za pending nabavke/situacije, neslaganje računa i minimum; dashboard, action list, reminder i prikaz su M12 granica. Spec 11 traži ih u Pregledu; audit M12 provjerava stvarni poklopac.
