# M11 — Dizajn toka po roli

**Snimak:** 2026-11-27 · **Normativno:** [specifikacija 11](../../specs/11-skladiste-nabavka-podizvodjaci.md) §§1, 3–5; [01-AUDIT.md](01-AUDIT.md).

**Namjena:** opisati bezbjedan tok kroz postojeće web ekrane i označiti praznine. Ovo nije odobrenje izmjene koda, proširenja role ili novog UI obrasca. M11 je statički audit; nema runtime dokaza.

## Role i granica pristupa

| Rola | Tok prema kodu/specu | Ograničenje |
|---|---|---|
| OWNER / ADMIN | Nabavka, partneri, skladište, podizvođači i odluke iznad praga. | Tenant i audit važe za svaki upis; odobrenje je zaseban prelaz. |
| PROJECT_MANAGER | Nabavka i podizvođači u dodijeljenom projektu; odobrava nabavku do praga. | Kupovina i podizvođači provode `PROJECTS`; skladišni servis ne prima taj scope (F001). |
| ACCOUNTANT | `purchase.view` i `subcontractors.view`; spec 11 ne daje `stock.view`. | Kod ipak daje `stock.view` i jedinične cijene (F002); ne smatrati UI sakrivanje kontrolom. |
| SITE_SUPERVISOR | `stock.view/manage` po specu; terenski transfer, minimum i popis. | Promjene i SITE skladište moraju biti u projektnom opsegu nakon razrješenja F001. |
| MECHANIC | `stock.view/manage`; prijem/izdavanje dijelova i kretanje zalihe. | Ne dobija `purchase.manage`; ograničiti SITE skladište scopeom, bez pretpostavke da je svaka zaliha centralna. |
| WORKER / DRIVER / MACHINE_OPERATOR | Nema M11 dozvola u pregledanoj matrici. | Odbiti na API-ju i prije side-effecta, ne samo sakriti akciju. |
| Druga firma / neprijavljen | Nema pristupa M11 zapisima ni metapodacima. | Provjeriti tenant i sesiju prije čitanja, promjene, ID lookup-a i priloga. |

Uloge `stock.view` i prilaz cijeni ostaju nerazriješeni dok vlasnik ne uskladi M9/M11 tekst s F8 komentarom. Ne proširivati ni sužavati pristup pretpostavkom.

## Tokovi na postojećim ekranima

1. **Skladište — `/ured/skladiste`.** Odabrati skladište, provjeriti stanje/minimum, pa izabrati transfer ili popis. Prije primjene prikazati sistemsko i izbrojano stanje; razlika iznad tolerancije ili nepoznata cijena traži razlog. Ispod minimuma je upozorenje, ne zabrana. Sadašnji ekran već prikazuje samo stanje/transfer/popise; ručne kretnje i detalj po skladištu nisu u njemu.
2. **Centralni katalog — `/ured/dijelovi`.** To je postojeći M9 ekran za CENTRAL artikle i njihove kretnje. Ne koristiti ga kao dokaz da su SITE skladišta pokrivena: servis bira CENTRAL kada `warehouseId` nedostaje. M11 višeskladišni unos/istorija zahtijeva scope, odabrano skladište i dogovor o namjeni ručnog IN/OUT (F001/F005).
3. **Zahtjev i narudžbenica — `/ured/nabavka`.** Unijeti projekat, stavke, valutu i obrazloženje; predaja snima prag. `SUBMITTED` iznad praga ne ide dalje bez OWNER/ADMIN odluke; odobren zahtjev može dati više narudžbenica. Prijem se veže na stvarnu stavku, količina se može primiti djelimično, a hitan prijem traži napomenu.
4. **Dobavljački račun — tab „Računi“.** Veže broj računa, datum, iznos i stavku prijema; mismatch se prikazuje kao upozorenje. Prije odobrenja provjeriti dobavljača, valutu, duplikat, količinu i projekat; odobrenje knjiži centralni trošak. Forma trenutno ne veže prilog (F004); ne prikazivati račun kao dokumentarno potpun dok odluka/prilog nisu potvrđeni.
5. **Partneri — `/ured/partneri`.** Primarni `kind` i dodatni `partner_roles` su različiti pojmovi. Promjena primarne vrste ne smije ukloniti prethodnu ulogu tiho; uloga koja postaje primarna mora ostati aktivna. Trenutna forma upravlja samo `kind`; dodatne uloge i kontaktni podaci ostaju otvoreni (F003).
6. **Ugovor i situacija — `/ured/podizvodjaci`.** Ugovor je vezan za projekat i aktivnu ulogu SUBCONTRACTOR; aneks traži razlog. Situacija čuva bruto, zadržavanje, garanciju i neto; prekoračenje ugovora je upozorenje, ne blokada. Odobrenje knjiži bruto jednom. Standardna forma ugovora ne šalje dokument (F004).
7. **Ručni trošak — projektni ekran M6.** M11 zahtjev koristi M6 kategoriju/ledger i postojeći M1 prilog; iznos iznad firmnog praga čeka OWNER/ADMIN. Isti `clientGeneratedId` vraća isti ishod; rejection ne knjiži ledger. Ne praviti drugi troškovni ledger u M11.

## Prevencija grešaka, podaci i sigurnost

- Svaki M11 servis koji radi s projektom prima `scope` i `projectIds`; list, detail, retry, read, create, patch i approve koriste isti predikat. `COMPANY` i `PROJECTS` slučajevi se testiraju zasebno. Do odluke F001 ne širiti projektni pristup preko skladišnih ruta.
- SITE skladište je projektno; CENTRAL/TANK klasifikovati tek nakon potvrde poslovnog pravila. Ne prihvatati klijentski warehouse/project par bez provjere da skladište pripada dozvoljenom projektu.
- `stock.view` nije zamjena za ovlaštenje na cijenu: odvojiti količinu od `unit_cost_amount` i testirati odgovor API-ja, ne samo kolone u tabeli. F002 prvo traži vlasničku odluku.
- Stanje ostaje zbir nepromjenjivih kretnji. Transfer je uparen i atomski; popis je idempotentan; nedostatak zalihe i brava su serverske kapije. Ručni `OUT` mora imati jasno poslovno značenje naspram `material_issues` koji pravi M6 trošak.
- Odobrenje koristi prag snimljen pri predaji. Zahtjev odbijen ili nacrt ne smije postati narudžbenica; odobren račun/situacija ne smije duplirati `cost_entries`.
- Broj računa je jedinstven po firmi/dobavljaču; mismatch je upozorenje, ne blokada. Ne poistovjećivati upozorenje o mismatch-u s plaćenim/odobrenim računom.
- Prilog se veže kroz M1 servis i tenant/entity/scope kontrolu. ID koji postoji u istoj firmi nije sam po sebi dokaz da pripada računu ili ugovoru. Potvrditi obaveznost prije dodavanja upload koraka (F004).
- Partner master je firmni katalog; projektni scope nabavke provjerava projekt dokumenta, ne filtrira dobavljače na dodjelu projekta. Zadržati tenant granicu i aktivnu odgovarajuću `partner_roles` ulogu.
- Nova stranica/pattern za detalj skladišta, multiwarehouse IN/OUT ili upload ne pretpostavlja se odobrenim. Zabilježiti `UI-ODOBRENJE`; prvo provjeriti može li postojeći `Card`, `DataTable`, `Dialog`, `FormGrid`, `Select`, `Alert` i `Button` pokriti potvrđeni tok.

## Međumodulske granice

- **M01:** identitet, audit i attachment servis; M11 ne pravi paralelni upload ni audit log.
- **M02:** zajednički `approval_requests`; M11 određuje prag i predmet, ne novi approval mehanizam.
- **M05/M09:** fuel entry i početni stock ledger; M11 upravlja warehouse/transfer/count proširenjem, bez drugog stanja goriva.
- **M06:** centralni troškovni ledger, kategorije, budžet i projekti/faze. M11 je izvor `PURCHASE`, `SUBCONTRACTOR` i ručnog approval zahtjeva.
- **M12:** Pregled, action lists, mismatch/minimum/odluke i obavještenja; M11 daje izvorne redove i semantiku, M12 je vlasnik prikaza i dostave.
