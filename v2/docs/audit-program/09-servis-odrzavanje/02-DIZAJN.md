# M09 — Dizajn toka po roli

**Snimak:** 2026-11-27 · **Normativno:** [specifikacija 09](../../specs/09-servis-odrzavanje.md) §§1, 3–5; `01-AUDIT.md`.

**Namjena:** siguran i razumljiv tok na postojećim servisnim ekranima. Ovo nije odobrenje za izmjenu koda niti nacrt novog vizuelnog obrasca.

## Uloge i granice

| Uloga | Ciljni posao po specifikaciji | Poslužiteljska granica |
|---|---|---|
| OWNER / ADMIN | Pregled, upravljanje nalogom, odobravanje iznad praga, pregled zaliha | Odobrenje je odvojeno od unosa; zahtjev mora odgovarati aktuelnoj procjeni. |
| PROJECT_MANAGER | Pregled servisa i zaliha; `service.manage` nije naveden u §3 | Kod mu trenutno daje upravljanje nalozima. Ne proširivati taj pristup dok vlasnik ne potvrdi namjeru. |
| SITE_SUPERVISOR | Pregled servisa i zaliha | Kod mu trenutno daje i `stock.manage`, što §3 ne navodi; odluka vlasnika prije izmjene. |
| MECHANIC | Rad na nalogu, sati, dijelovi, planovi; bez odobrenja vlastitog troška | `service.manage` i `stock.manage`; ne dobija `service.approve`. |
| ACCOUNTANT | §3 ne navodi `service.view` ni `stock.view` | Kod vraća naloge, stvarne troškove i cijenu zalihe. Zadržati deny ili proširiti samo nakon vlasnikove odluke. |
| MACHINE_OPERATOR | §3 API tabele navodi `equipment.view` za održavanje i pouzdanost | Te rute trenutno provjeravaju `service.view`, pa uloga ne prolazi; uskladiti permission i podatke koje endpoint šalje. |
| WORKER / DRIVER | Nema M09 prava u matrici §3 | Odbiti API poziv; skriven link nije kontrola pristupa. |
| Druga firma / neprijavljen | Bez naloga, dijelova, iznosa i statusa | Tenant filter/RLS i autentikacija moraju odbiti zahtjev bez otkrivanja ID-a ili sadržaja. |

**Otvorena odluka:** pregledati stvarne akcije u `04-MATRICA.md` i potvrditi dodatni pristup ACCOUNTANT-a, PROJECT_MANAGER-a i SITE_SUPERVISOR-a. Dizajn ne pretpostavlja da je trenutni permission kod ciljna politika.

## Tok na postojećim ekranima

1. `/ured/servis` ostaje radionica i ulaz u postojeći red čekanja. `DataTable` prikazuje mašinu, status, prioritet, mehaničara, zastoj, trošak i approval; postojeći filteri i akcije `Start`, `Čeka dio` i `Završi` ostaju u istom obrascu.
2. Kreiranje/izmjena naloga koristi postojeći detalj i API. Predračun bez vrijednosti može ostati nepoznat; tekst koji nije novac i negativan iznos ne smiju se tiho prevesti u nulu. Projekat, mašina, partner i fault ostaju u tenant/scope validaciji.
3. Ako je procjena iznad firmnog praga, nalog nosi OPEN zahtjev sa istim iznosom i valutom. Promjena predračuna dok zahtjev čeka mora stvoriti novu osnovu za odobrenje; `Start` ostaje blokiran sve dok OWNER/ADMIN ne odobri baš aktuelni iznos.
4. Odobrenje ne daje pravo mehaničaru da odobri vlastiti unos. Odbijanje koristi postojeći dijalog/akciju razloga i vodi u `CANCELLED`; opšti cancel tok ostaje neodlučen u specifikaciji.
5. Detalj `/ured/servis/[id]` ostaje mjesto za događaje, dijelove, sate, trošak rada/dijelova/vanjskog servisa, odobrenje i garanciju. Nula stvarnog troška je poznata nula: uspješan završetak knjiži 0, a ne predračun.
6. M6 dobija jedan izvorni `SERVICE_ORDER` red. Mašina bez projektnog nosioca ostaje samo trošak mašine; nalog vezan za projekat prenosi jedan trošak na projekat. M9 ne uređuje M6 ledger ni njegov scope.
7. `/ured/servis/planovi` koristi šablon i plan uz stvarnu jedinicu mašine. HOURS i KM ne smiju porediti neuporedive izvore; `DAYS` koristi firmni poslovni datum. Po zatvaranju preventivnog naloga plan se pomjera iz stvarnog brojila/dana i idempotentno otvara sljedeći ciklus.
8. `/ured/masine/[id]` prikazuje planove, historiju, MTBF/MTTR i trošak/h. Datumi se računaju iz istog firmnog kalendara kao satnica i M6 knjiženje; postojeće vrijednosti ostaju historijski snapshot.
9. `/ured/dijelovi` i detalj naloga prikazuju stanje iz kretnji. Izdavanje dijela je OUT kretnja i idempotentna veza na nalog; M11 preuzima višestruka skladišta/popise/nabavku, ne paralelno stanje. Spec 09 navodi M10, a INVENTAR M11.
10. `reminders.scan` i kartica servisa na Pregledu troše M09 izračun; broj čekanja odobrenja mora se zasnivati na OPEN zahtjevu, a odredišni link mora primijeniti isti status koji kartica prikazuje. Isporuka i zajedničko rangiranje ostaju M12 granica.

## Prevencija grešaka i sigurnost

- Testirati HTTP/API i DB rezultat prije popravke nalaza S0; provjeriti da odbijeni unos nije ostavio nalog, approval zahtjev, trošak, događaj ili zalihu.
- Predračun, valuta i iznos zahtjeva moraju biti vezani za istu verziju naloga; serijalizovati PATCH/approve/start i provjeravati iznos unutar te transakcije.
- Trošak poznat kao nula ne smije se spajati sa „nema podatka“. Pending se koristi samo za stvarno nepoznat iznos.
- Svi novčani iznosi ostaju centi/`Money`; ne koristiti floating point za satnicu, parts cost ili ledger. Storno je zaseban M6 tok, ne prepisivanje starog reda.
- Sati, brojilo i lokalni datum moraju biti provjereni prema relevantnom M4/M5 izvoru i firmnoj zoni. Worker i UI moraju dijeliti istu funkciju praga.
- Read i write endpointi primjenjuju tenant i scope nezavisno od UI-ja; M09 role matrix važi jednako za listu, detalj, planove, zalihe, dijelove i sync ulaz.
- M05 odobrenje kvara ostaje prethodni M05 tok. Ne uvoditi M9 alternativu za OPEN fault niti ponavljati M05-F002.

## Granice UI-ja

Dizajn koristi postojeće `PageHeader`, `DataTable`, `FilterBar`, `Select`, `Checkbox`, `Alert`, `Button`, karticu mašine i detalj naloga. Ne predlaže novu komponentu ni novu vrstu ekrana; ako testovi traže novi approval inbox ili dijalog, plan mora označiti `UI-ODOBRENJE` prije izrade.
