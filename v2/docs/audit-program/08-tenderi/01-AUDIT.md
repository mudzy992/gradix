# M08 — Tenderi: statički audit cijene i pristupa

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **HEAD:** `e14fb52`.

**Normativno:** [specifikacija 08](../../specs/08-tenderi.md) §§1.1–1.7, 3–5. Modul 8 je vlasnik tendera, cijene, checkliste, ishoda i konverzije; veze prema modulima 2, 6, 11 i 12 evidentiraju se u `../00-VEZE.md` bez audita tuđih tokova.

## Opseg i dokazni standard

Statički pregledani su specifikacija, tender API/servisi, dozvole i scope, migracije, UI, izvozi i postojeći testni ankeri. Testovi, lint aplikacije, build, DB/RLS probe, deploy i pilot nisu pokrenuti. `COVERED` u matrici označava samo postojanje testa, ne prolaz.

## Planirano naspram postojećeg

- Tok od `OPPORTUNITY` do terminalnih statusa ima eksplicitnu matricu; servis dodatno provjerava odluku, rok i checklistu prije `SUBMITTED`, a ishod prije zatvaranja (`tender-status.ts:35-78`; `tender-service.ts:253-350`).
- `tenders.view` imaju OWNER, ADMIN, PROJECT_MANAGER i ACCOUNTANT; manage/convert/outcome imaju OWNER, ADMIN i PROJECT_MANAGER; `price.manage` imaju prve tri, a `price.approve` samo OWNER/ADMIN (`permissions.ts:264-280`).
- `PROJECTS` scope tendera traži konvertovani projekat i važeću dodjelu; kreiranje tendera traži `COMPANY`. `withCompany`, `tenderRecordAllowed` i tenant RLS su prisutni; projektni scope nije DB politika (`tender-scope.ts:7-36`; migracije R7/F7).
- Kalkulacija, resursi i revizije servisno traže `tenders.price.manage`. Izuzetak je BOQ GET: ruta i servis traže samo `tenders.view`, a vraćaju trošak po jedinici i ukupan interni trošak (`api/tenders/[id]/boq/route.ts:15-22`; `tender-pricing.ts:121-157`).
- List/detail, tenderski CSV i `loadTendersReport` vraćaju ponuđenu vrijednost; marža se filtrira dozvolom `price.manage`. Ovi površinski pregledi ne uklanjaju direktni BOQ API pristup ACCOUNTANT-u (`tender-map.ts:65-98`; `api/tenders/export/route.ts:17-33`; `report-tenders.ts:13-34`).
- Cijena se računa u revizije. Revizija koja traži odobrenje ostaje neodobrena, ali ipak postaje `current_revision` i prepisuje `submitted_value_cents`; statusna kapija ne provjerava odobrenje (`tender-pricing.ts:678-805`; `tender-service.ts:288-325`).
- PATCH tendera dopušta direktnu ručnu promjenu `submitted_value_cents` uz razlog od 3 znaka, preko `tenders.manage`, bez nove revizije ili `price.approve` provjere (`tender-service.ts:448-541`).
- Konverzija uzima zadnju odobrenu reviziju za `contract_value_cents`, kopira ponuđenu `unit_price_cents` u M6 BOQ i ne prenosi tender `unit_cost_cents`; claim i prijenos su u jednoj tenant transakciji (`tender-convert.ts:133-168,234-245,311-335`). Vrijednost i izolaciju konverzije treba ciljano testirati.
- M8 veže naručioca na `partners`; M11 dodaje `partner_roles`, bez utvrđenog toka nabavke ili podizvođača iz tendera. Create provjerava aktivnog partnera, ali ne njegovu ulogu; PATCH `partnerId` nema istu provjeru. Semantika primarne vrste naspram aktivne uloge ostaje otvorena.
- Kontrolna lista, garancije, ishodi, kalendar, dashboard i podsjetnici dijele odgovornost s M2/M12. M8 je provjeren statički; isporuka podsjetnika i dashboard signala nije runtime potvrđena.

## Privremeni nalazi

M08-F001 | S0 privremena | ACCOUNTANT može čitati internu kalkulaciju preko BOQ GET-a: `tenders.view` otvara rutu koja vraća `unitCostAmount` i `totalCostAmount`, suprotno specu 08 §1.7/26. | Dokaz: `v2/apps/web/src/app/api/tenders/[id]/boq/route.ts:15-22`; `v2/apps/web/src/server/tender-pricing.ts:121-157`; `v2/apps/web/src/server/permissions.ts:265,278-280`. | Prijedlog: tražiti `tenders.price.manage` u ruti i servisu; dodati API test koji provjerava tijelo odgovora.

M08-F002 | S0 privremena | PM može predati tender s neodobrenom aktuelnom revizijom: ponuđena vrijednost se pomjeri, ali `SUBMITTED` ne provjerava odobrenje. | Dokaz: `tender-pricing.ts:757-786`; `tender-service.ts:288-325`; migracija `20261125120000_f7_1_tenderi:212-213,451-482`. | Prijedlog: vezati predaju za odobreni `current_revision`; dodati servisni i DB test.

M08-F003 | S0 privremena | PM može PATCH-om promijeniti ponuđenu cijenu uz razlog, bez revizije i `price.approve`; predaja i M6 konverzija mogu koristiti različite vrijednosti. | Dokaz: `route.ts:38-60`; `tender-service.ts:497-541`; `tender-convert.ts:133-168`. | Prijedlog: sve izmjene cijene voditi kroz reviziju i istu approval kapiju; testirati predaju i konverziju.

M08-F004 | S1 privremena | Neuspješan status u PATCH-u može vratiti grešku, a ipak sačuvati druga polja iz istog zahtjeva jer ih servis ažurira prije kapije, a `withCompany` potvrđuje transakciju kad callback vrati rezultat. | Dokaz: `v2/apps/web/src/server/tender-service.ts:525-574`; `v2/packages/db/src/tenant.ts:77-82`. | Prijedlog: validirati prelaz prije izmjena ili eksplicitno poništiti transakciju; testirati da odbijeni PATCH nema nikakav side-effect.

## Otvorene granice i ograničenja

- M8 create traži aktivnog partnera, a PATCH ne provjerava ni aktivnost ni ulogu. M11 uvodi višestruke `partner_roles`; ciljnu semantiku CLIENT/partner_roles zabilježiti prije izmjene ugovora.
- M8 konverzija je granica prema M6; ovaj audit ne ocjenjuje project BOQ, ugovorni scope ni M6 finansijske dozvole. M12 je vlasnik zajedničkog dashboarda, izvještaja i worker obavještenja.
- Postojeći testovi pokrivaju statusnu matricu, checklistu, prag cijene, ACCOUNTANT zabranu na obračunu, osnovnu izolaciju i konverziju. Ne pokrivaju BOQ GET za ACCOUNTANT, predaju neodobrene revizije, ručni price PATCH ni rollback povratnog ishoda.
- Nema runtime potvrde za nijedan nalaz. Nisu mijenjani poslovni kod, testovi ni migracije.