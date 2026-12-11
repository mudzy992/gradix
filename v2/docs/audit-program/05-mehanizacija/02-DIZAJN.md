# M05 — Kvarovi: ciljni dizajn odobrenja

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 05](../../specs/05-mehanizacija.md), `ODLUKE.md` (D-040), [RULES](../RULES.md).

**Status:** vlasnik je potvrdio politiku ispod praga i uključivi prag; implementacija M05-F001/F002 slijedi nakon crvenih testova. M9 handoff je ograničen na vezu kvar→servisni nalog i opisan je u [00-VEZE.md](../00-VEZE.md).

**Vlasnikova izjava (potvrda u ovom razgovoru):** create/sync ispod praga odmah postavlja `APPROVED`; `revise` nikad ne postavlja `APPROVED`; jednak prag koristi `>=` i traži OWNER/ADMIN odobrenje. `ODLUKE.md` nije mijenjan.

## 1. Cilj i granice

Ovaj dizajn zatvara bypass `revise → APPROVED` za kvar iznad praga i sprečava servisni nalog prije odobrenja. Vlasnik odobrava kroz `machines.fault.approve`; servisni nalog nastaje samo nakon tog toka. Ostatak M5, uključujući sate, gorivo, ture i kalendare, nije predmet ovog dizajna.

M9 je vlasnik `/api/service-orders/**` i `service_orders`; M5 je vlasnik kvara i `machine_faults`. Izmjena M9 se planira samo kao obavezna granica ovog toka, ne kao audit cijelog M9.

### 1.1 Etapa A — statički inventar upisnih puteva

Mapiranje trenutnog koda prije ispravki; M9 je ograničen na kvar→servisni nalog, ne audit modula.

| Putanja/upis | Rola / DB principal | Trenutni status i veza naloga |
|---|---|---|
| `POST /api/machine-faults` → `createMachineFault` | `machines.fault.create`: OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, MACHINE_OPERATOR, MECHANIC | Bez iznosa → `OPEN`; < prag → `APPROVED`; `>=` → `WAITING_APPROVAL` + OPEN zahtjev. Trigger otvara nalog na `APPROVED`. |
| `POST /api/machine-faults/:id/revise` → `reviseMachineFault` | `machines.fault.revise`: OWNER, ADMIN, PROJECT_MANAGER, MECHANIC | Prima `APPROVED` kao validan status; UPDATE + revizija ne zatvaraju zahtjev. DB trigger zatim otvara nalog. |
| `POST /api/machine-faults/:id/approve` / `reject` → `decide` | `machines.fault.approve`: OWNER, ADMIN | Approve traži `WAITING_APPROVAL` + OPEN zahtjev; prvo odobri zahtjev, zatim fault → `APPROVED` i trigger otvori nalog. Reject → zahtjev `REJECTED`, fault `CANCELLED`; cancel trigger gasi nalog ako postoji. |
| `POST /api/sync/push` `machine_fault` → `applyFaultSyncItem` | Stavka: MACHINE_OPERATOR ili MECHANIC; širi push guard ne mijenja item-role provjeru | Create-only; < prag → `APPROVED`, `>=` → `WAITING_APPROVAL` + zahtjev, bez iznosa → `OPEN`; nema revise putanje. |
| `POST /api/machine-daily-checks` kritični FAIL → `createDailyCheck` | `machines.check.create`: OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, MACHINE_OPERATOR, MECHANIC | Kritični nalaz pravi `OPEN` fault bez procijenjenog iznosa/naloga. Sync `machine_daily_check` trenutno sprema pregled, ne kreira fault. |
| DB `machine_faults_open_service_order` trigger (F4.2; funkcija zamijenjena F8.1) | DB principal s INSERT/UPDATE na fault tabeli | `AFTER INSERT OR UPDATE OF status`; bilo koji prelaz/unos u `APPROVED` pravi `origin=FAULT` nalog bez provjere zahtjeva/praga. Zaseban CANCELLED trigger ažurira postojeći nalog. |
| `POST /api/service-orders` → `createServiceOrder`, `origin: FAULT` | `service.manage`: OWNER, ADMIN, PROJECT_MANAGER, MECHANIC | `faultId` nije obavezan; COMPANY scope preskače lookup, ostali provjeravaju samo postojanje i machine/project vezu. Ne provjerava `APPROVED`; može prihvatiti OPEN ili vezati ID uz drugi origin. |
| Direktni `INSERT/UPDATE service_orders(fault_id, origin)` | `gradix_app` ima SELECT/INSERT/UPDATE; RLS je tenant-scope | FK/unikat provjeravaju vezu/duplikat, ne status odobrenja ni origin↔fault obaveznost; nema DB status guarda za vezu. |
| `openPreventiveOrders` → `maintenance-service.ts` | worker / poziv maintenance API-ja | Upisuje `origin=PREVENTIVE`, `fault_id` izostavljen; nije putanja koja veže kvar. `service-order-patch.ts` ne mijenja `fault_id` ni `origin`. |

## 1.2 Nalazi: crveni test, baseline, minimalna ispravka

Crveni runtime testovi nisu pokrenuti: zavisnosti nisu instalirane, a `DATABASE_URL` i `DATABASE_ADMIN_URL` nisu postavljeni. Pokušaj `corepack pnpm --filter @gradix/web test -- src/server/f8-service-orders.integration.test.ts` izašao je 1 prije Vitest-a: `Cannot find module .../apps/web/node_modules/vitest/vitest.mjs`. Testni ishod zato nije provjeren; statički dokaz nije runtime dokaz.

| Nalaz | Crveni test (prvi korak nakon potvrde) | Baseline izlaz | Minimalna ispravka | Zeleni izlaz koji treba dokazati |
|---|---|---|---|---|
| M05-F001 | API revise: PM/MECH postavlja `APPROVED` iznad praga; DB INSERT/UPDATE bez odobrenog zahtjeva. | Nije pokrenuto; postojeći test pokriva `IN_PROGRESS`, ne direktni `APPROVED`. | API odbija `NEEDS_APPROVAL`; DB trigger čuva INSERT/UPDATE po pragu `>=` i zahtjevu. Create/sync ispod praga smije odobriti automatski. | 403, stanje/OPEN zahtjev ostaju, bez revisiona/naloga; DB odbija. OWNER/ADMIN approve uspije. |
| M05-F002 | M9 POST `origin=FAULT` za OPEN kvar; DB INSERT/UPDATE naloga s tom vezom. | Nije pokrenuto; test `kvar unutar garancije nosi warranty_claim i trošak je 0,00` trenutno očekuje 200 za OPEN fault. | Servis traži `faultId` i `APPROVED`; DB trigger odbija neodobrenu fault vezu na INSERT/UPDATE. | API `FAULT_NOT_APPROVED`, bez naloga/audita; DB odbija. M5 approve pravi tačno jedan nalog. |

**Dizajn testova nakon odobrenja:** E2E u `v2/apps/web/e2e`, postojeća oznaka `@deep-mehanizacija`: revise iznad praga je odbijen; M9 odbija nalog iz OPEN kvara; OWNER i ADMIN odobravaju preko approve rute i nastaje tačno jedan nalog. Testovi nisu dodani niti pokrenuti.

## 2. Uloge i tok

| Uloga | Prijava/izmjena | Odobrenje troška | Ciljni rezultat |
|---|---|---|---|
| `OWNER`, `ADMIN` | Prijava i korekcija po postojećim dozvolama | Samo `machines.fault.approve` | `WAITING_APPROVAL` prelazi u `APPROVED` nakon zatvaranja zahtjeva |
| `PROJECT_MANAGER`, `MECHANIC` | `machines.fault.revise` | Nema pravo odobrenja | Iznad praga pokušaj `status: APPROVED` odbija se sa `NEEDS_APPROVAL` |
| `SITE_SUPERVISOR`, `MACHINE_OPERATOR` | Prijava; bez `revise` | Nema pravo odobrenja | Ne mogu mijenjati status kroz approve/revise rute |
| `ACCOUNTANT` | Pregled, bez `revise` | Nema pravo odobrenja | Read-only za ovaj tok |
| Druga firma/neprijavljen | Bez tenant sesije ili resursa u firmi | Nema | Odbijanje na API granici; DB RLS ostaje dodatna granica |

### 2.1 Odobreni tok iznad praga

1. Create ili sync za iznos iznad praga ostavlja kvar u `WAITING_APPROVAL` i pravi jedan `OPEN` zahtjev u `approval_requests`.
2. `revise` smije zapisati korekciju, ali status `APPROVED` ne može prebaciti; odgovor koristi postojeći API ishod `FORBIDDEN` i kod `NEEDS_APPROVAL`.
3. Samo OWNER/ADMIN poziva `machines.fault.approve`. Server provjerava scope, `WAITING_APPROVAL` i otvoren zahtjev, zatim u istoj transakciji zatvara zahtjev kao `APPROVED` i mijenja status kvara.
4. DB guard dopušta prelaz tek kad postoji odgovarajući odobreni zahtjev iste firme/kvara; trigger zatim otvara najviše jedan servisni nalog.
5. Bez odobrenog zahtjeva status ostaje nepromijenjen i nalog ne nastaje; neuspjeli pokušaj nema revision, audit ili drugi bočni upis osim ako budući ugovor to izričito odredi.

### 2.2 Iznos ispod praga i jednakost — vlasnikova potvrda

Vlasnik potvrdio: create/sync sa procjenom strogo ispod praga odmah postavlja `APPROVED` i DB trigger otvara jedan servisni nalog; `revise` nikad ne postavlja `APPROVED`, ni ispod praga. Bez procjene troška kvar ostaje `OPEN`.

Vlasnik potvrdio uključivi prag: iznos jednak ili veći od praga ide u `WAITING_APPROVAL` i zahtijeva OWNER/ADMIN tok. DB guard provjerava isti `>=` prag; ispod njega create/sync `APPROVED` ne traži approval request.

### 2.3 Servisni nalog — M9 granica

`origin: FAULT` u M9 mora imati `faultId` i ne smije stvoriti nalog dok povezani kvar nije odobren; drugi `origin` ne smije vezati kvar. M9 servis provjerava status kvara, tenant, mašinu i projekat; DB FK/guard sprečava drugi upisni put. Automatski trigger ostaje idempotentan po `company_id, fault_id`.

Spec 05 §1.6.25 kaže Modul 8, a inventar i sadašnji kod servisnih naloga su M9; broj modula ostaje zabilježen u `00-VEZE.md`, bez pretpostavke da su M8/M9 isti ownership.

## 3. API i DB zaštita

- U `reviseMachineFault` odbiti `payload.status === 'APPROVED'` iznad praga prije `UPDATE` i prije append-only revision upisa; vratiti stabilni kod `NEEDS_APPROVAL`.
- U `approveMachineFault` zadržati role/scope/state provjere i atomski ažurirati odobreni zahtjev i kvar. Provjeriti da se odobreni zahtjev odnosi na isti tenant, kvar, iznos i valutu.
- PostgreSQL `CHECK` ne provjerava drugu tabelu. Aditivni DB guard na fault INSERT/UPDATE dopušta automatski `APPROVED` ispod praga; na `>=` traži odgovarajući `approval_requests.status='APPROVED'`.
- Guard pokriva INSERT i UPDATE `APPROVED`; trigger za servisni nalog radi tek nakon uspješne validacije. Zahtjev mora odgovarati istom tenant-u, kvaru, iznosu i valuti.
- U M9 API-ju provjeriti `fault.status='APPROVED'` za fault-origin nalog i odbiti neodobren kvar stabilnim kodom, npr. `FAULT_NOT_APPROVED`; zadržati DB ograničenje veze i jedinstvenosti.
- Dodati integracione testove kroz API i DB principal: odbijanje bez side-effecta, uspješan approve i tačno jedan nalog, direct DB insert/update bez odobrenja odbijen, M9 create nad `OPEN` kvarom odbijen.

## 4. Postojeća UI površina

| Površina | Postojeće ponašanje | Ciljna granica bez novog obrasca |
|---|---|---|
| `/ured/kvarovi` | Lista i filteri; server šalje `canCreate`, `canRevise`, `canApprove` | Zadržati postojeću tabelu i capability prikaz; API je autoritativan |
| `FaultActions` | OWNER/ADMIN vidi `Odobri`/`Odbij` na `WAITING_APPROVAL`; revise ima zaseban dijalog razloga | Ne dodavati odobrenje u revise dijalog; prikazati API grešku `NEEDS_APPROVAL` kroz postojeći alert |
| M9 servisni nalog | Postojeći servisni unos može označiti `origin: FAULT` | Sakriti/odbiti izbor neodobrenog kvara; bez novog vizuelnog obrasca bez `UI-ODOBRENJE` |

Skriveno dugme nije sigurnosna kontrola. Direktni API zahtjev, M9 servis i DB trigger moraju provoditi istu granicu.

## 5. Preostala koordinacija

- Vlasnik je potvrdio politiku ispod praga i `>=`; pojedinosti su zapisane u §2.2.
- M9 je označen u inventaru/kodu, dok spec 05 §1.6.25 kaže Modul 8; neslaganje ostaje u `00-VEZE.md`, bez širenja ovog audita.
- Ranije tačke 1–7 o istoj klasi greške na susjednim rutama ostaju na snazi; prije zatvaranja plana prenijeti postojeće kriterije/testove bez preformulisanja ili odbacivanja.

Implementirati samo M05-F001/F002 i nužan create/sync status iz vlasnikove potvrde; bez širenja na druge M5 površine.
