# M05 — Kvarovi: ciljni dizajn odobrenja

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 05](../../specs/05-mehanizacija.md), `ODLUKE.md` (D-040), [RULES](../RULES.md).

**Status:** Crveno na neizmijenjenom kodu: [CI 48839351081](https://github.com/mudzy992/gradix/actions/runs/48839351081), SHA `ba84fb711281d024073d568c93a3646f8a6b262a`; [MinIO 48839351091](https://github.com/mudzy992/gradix/actions/runs/48839351091) je uspješan. D-045 dopušta samo P1 (M05-F001/F002) i P3; P2 (M05-F003) nije odobren dok vlasnik ne odluči. Prag ostaje `>=`; bez drugih M5 površina i M7. M9 handoff je ograničen na vezu kvar→servisni nalog i opisan je u [00-VEZE.md](../00-VEZE.md).

**Vlasnikova izjava (potvrda u ovom razgovoru):** create/sync ispod praga odmah postavlja `APPROVED`; `revise` nikad ne postavlja `APPROVED`; jednak prag koristi `>=` i traži OWNER/ADMIN odobrenje. `ODLUKE.md` nije mijenjan.

## 1. Cilj i granice

Ovaj dizajn zatvara bypass `revise → APPROVED` za kvar iznad praga i sprečava servisni nalog prije odobrenja. Vlasnik odobrava kroz `machines.fault.approve`; servisni nalog nastaje samo nakon tog toka. Ostatak M5, uključujući sate, gorivo, ture i kalendare, nije predmet ovog dizajna.

M9 je vlasnik `/api/service-orders/**` i `service_orders`; M5 je vlasnik kvara i `machine_faults`. Izmjena M9 se planira samo kao obavezna granica ovog toka, ne kao audit cijelog M9.

### 1.1 Etapa A — statički inventar upisnih puteva

Mapa upisnih puteva; crveni baseline je u §1.2, a ciljna P1 zaštita je označena u relevantnim redovima. M9 je ograničen na kvar→servisni nalog.

| Putanja/upis | Rola / DB principal | Trenutni status i veza naloga |
|---|---|---|
| `POST /api/machine-faults` → `createMachineFault` | `machines.fault.create`: OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, MACHINE_OPERATOR, MECHANIC | Bez iznosa i < prag trenutno → `OPEN` (ispod praga je P2, nije odobren); `>=` → `WAITING_APPROVAL` + OPEN zahtjev. Trigger otvara nalog na `APPROVED`. |
| `POST /api/machine-faults/:id/revise` → `reviseMachineFault` | `machines.fault.revise`: OWNER, ADMIN, PROJECT_MANAGER, MECHANIC | `APPROVED` vraća FORBIDDEN/`NEEDS_APPROVAL` prije UPDATE-a i revision upisa; approve je zasebna ruta. |
| `POST /api/machine-faults/:id/approve` / `reject` → `decide` | `machines.fault.approve`: OWNER, ADMIN | Approve traži `WAITING_APPROVAL` + OPEN zahtjev; prvo odobri zahtjev, zatim fault → `APPROVED` i trigger otvori nalog. Reject → zahtjev `REJECTED`, fault `CANCELLED`; cancel trigger gasi nalog ako postoji. |
| `POST /api/sync/push` `machine_fault` → `applyFaultSyncItem` | Stavka: MACHINE_OPERATOR ili MECHANIC; širi push guard ne mijenja item-role provjeru | Create-only; < prag trenutno ostaje `OPEN` (P2, nije odobren); `>=` → `WAITING_APPROVAL` + zahtjev, bez iznosa → `OPEN`; nema revise putanje. |
| `POST /api/machine-daily-checks` kritični FAIL → `createDailyCheck` | `machines.check.create`: OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, MACHINE_OPERATOR, MECHANIC | Kritični nalaz pravi `OPEN` fault bez procijenjenog iznosa/naloga. Sync `machine_daily_check` trenutno sprema pregled, ne kreira fault. |
| DB `machine_faults_open_service_order` trigger (F4.2; funkcija zamijenjena F8.1) | DB principal s INSERT/UPDATE na fault tabeli | Postojeći AFTER trigger otvara nalog na `APPROVED`; nova BEFORE zaštita prethodno traži APPROVED zahtjev za poznat iznos `>=` praga. CANCELLED trigger ostaje neizmijenjen. |
| `POST /api/service-orders` → `createServiceOrder`, `origin: FAULT` | `service.manage`: OWNER, ADMIN, PROJECT_MANAGER, MECHANIC | `origin: FAULT` traži `faultId`; svaki proslijeđeni `faultId` provjerava tenant, machine/project i `status=APPROVED`. Ostali M9 tokovi nisu prošireni. |
| Direktni `INSERT/UPDATE service_orders(fault_id, origin)` | `gradix_app` ima SELECT/INSERT/UPDATE; RLS je tenant-scope | Aditivni DB guard za svaki fault link traži `APPROVED` i podudaran tenant/machine/project; `origin=FAULT` traži `fault_id`. |
| `openPreventiveOrders` → `maintenance-service.ts` | worker / poziv maintenance API-ja | Upisuje `origin=PREVENTIVE`, `fault_id` izostavljen; nije putanja koja veže kvar. `service-order-patch.ts` ne mijenja `fault_id` ni `origin`. |

## 1.2 Nalazi: crveni test, baseline, minimalna ispravka

Crveno na neizmijenjenom kodu: [CI 48839351081](https://github.com/mudzy992/gradix/actions/runs/48839351081), SHA `ba84fb711281d024073d568c93a3646f8a6b262a`.
[CI 48954964207] na `dc9e38e` pao je na DB integracijama; anotacije bilježe P2, OPEN fault u warranty testu i neispravne M9 fixture-e. [MinIO 48954964223] je uspješan.
[CI 48956030499] na `cb4612e` opet je pao: P2 ostaje crven; warranty test dobio 500, a scope fixture udario unique indeks. Data-health više nije anotiran kao pad.
[MinIO 48956030496] je uspješan. [CI 48956822146] na `39a5822` ima samo dvije P2 anotacije (`OPEN`/0 umjesto `APPROVED`/1); F8/scope/data-health fixture greške više nisu anotirane. [MinIO 48956822162] je uspješan.
DB log/summary download završio je `EOF`; nema anotiranog P1 pada, ali ni nezavisne potvrde prolaza. E2E/a11y/post-test preflight su preskočeni; P3 runtime nije potvrđen.
Lokalno 62 DB testa `skipped` zbog DB URL-ova.

`git log --oneline -- <fajl>` vraća `ba84fb7 test(m05): add approval and service-order regression tests` za svaki fajl ispod; commit je prethodio ovoj frazi.
- `machine-fault.integration.test.ts`: revise i fault DB INSERT/UPDATE guard testovi padaju (`expected 200 to be 403`; `expected undefined to be truthy`).
- `f8-service-orders.integration.test.ts`: M9 API/DB INSERT/UPDATE guard testovi padaju (`expected 200 to be 403`; `expected undefined to be truthy`).
- `phase4.integration.test.ts` i `equipment-scope.integration.test.ts`: P2 create/sync očekuju `APPROVED`/1, dobijaju `OPEN`/0; testovi ostaju netaknuta crvena kapija.
- `mehanizacija-deep.spec.ts`: P3 revise/M9/OWNER/ADMIN scenariji su u istom commitu; CI je preskočio E2E nakon pada integracijskih testova.

| Nalaz | Regresioni test | Baseline izlaz | Minimalna ispravka | Zeleni izlaz koji treba dokazati |
|---|---|---|---|---|
| M05-F001 | API revise: PM/MECH postavlja `APPROVED` iznad praga; DB INSERT/UPDATE bez odobrenog zahtjeva. | [CI 48839351081] revise: `expected 200 to be 403`; DB INSERT/UPDATE guard: `expected undefined to be truthy`. | Revise vraća FORBIDDEN/`NEEDS_APPROVAL`; DB štiti INSERT/UPDATE i prag `>=`. | 403 bez status/revision/nalog upisa; DB odbija. OWNER/ADMIN approve uspije. |
| M05-F002 | M9 POST `origin=FAULT` za OPEN kvar; DB INSERT/UPDATE naloga s tom vezom. | [CI 48839351081] M9 API za OPEN kvar: 200 (očekivano 403); service-order INSERT/UPDATE guard: `expected undefined to be truthy`. | Servis traži `faultId` i `APPROVED`; DB trigger odbija neodobrenu fault vezu na INSERT/UPDATE. | API `FAULT_NOT_APPROVED`, bez naloga/audita; DB odbija. M5 approve pravi tačno jedan nalog. |

**P3 E2E:** `v2/apps/web/e2e/mehanizacija-deep.spec.ts` koristi `@deep-mehanizacija` za revise iznad praga, M9 nalog iz OPEN kvara te OWNER i ADMIN approve sa jednim nalogom. Spec je u `ba84fb7`; CI 48839351081 preskočio je E2E nakon pada testova, runtime nije provjeren.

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

Vlasnik potvrdio uključivi prag: iznos jednak ili veći od praga ide u `WAITING_APPROVAL` i zahtijeva OWNER/ADMIN tok. DB guard provjerava isti `>=` prag; ispod njega create/sync `APPROVED` ne traži approval request. D-045 ne odobrava implementaciju P2/M05-F003 u ovoj fazi.

### 2.3 Servisni nalog — M9 granica

`origin: FAULT` u M9 mora imati `faultId`; svaki proslijeđeni `faultId` mora biti odobren i odgovarati tenant-u, mašini i projektu. API i DB odbijaju vezu na neodobren kvar. Ovo ne mijenja druge M9 tokove; automatski trigger ostaje idempotentan po `company_id, fault_id`.

Spec 05 §1.6.25 kaže Modul 8, a inventar i sadašnji kod servisnih naloga su M9; broj modula ostaje zabilježen u `00-VEZE.md`, bez pretpostavke da su M8/M9 isti ownership.

## 3. API i DB zaštita

- U `reviseMachineFault` odbiti svaki `payload.status === 'APPROVED'` prije `UPDATE` i append-only revision upisa; vratiti stabilni kod `NEEDS_APPROVAL`.
- U `approveMachineFault` zadržati role/scope/state provjere i atomski ažurirati odobreni zahtjev i kvar. Provjeriti da se odobreni zahtjev odnosi na isti tenant, kvar, iznos i valutu.
- PostgreSQL `CHECK` ne provjerava drugu tabelu. Aditivni DB guard na fault INSERT/UPDATE dopušta postojeće `APPROVED` putanje bez procjene i ispod praga; za poznat iznos `>=` praga traži odgovarajući `approval_requests.status='APPROVED'`.
- Guard pokriva INSERT i UPDATE `APPROVED`; trigger za servisni nalog radi tek nakon uspješne validacije. Zahtjev mora odgovarati istom tenant-u, kvaru, iznosu i valuti.
- U M9 API-ju odbiti svaki proslijeđeni `faultId` čiji kvar nije `APPROVED`, stabilnim kodom `FAULT_NOT_APPROVED`; `origin=FAULT` traži `faultId`. Ostali M9 tokovi nisu predmet izmjene.
- Dodati integracione testove kroz API i DB principal: odbijanje bez side-effecta, uspješan approve i tačno jedan nalog, direct DB insert/update bez odobrenja odbijen, M9 create nad `OPEN` kvarom odbijen.

## 4. Postojeća UI površina

| Površina | Postojeće ponašanje | Ciljna granica bez novog obrasca |
|---|---|---|
| `/ured/kvarovi` | Lista i filteri; server šalje `canCreate`, `canRevise`, `canApprove` | Zadržati postojeću tabelu i capability prikaz; API je autoritativan |
| `FaultActions` | OWNER/ADMIN vidi `Odobri`/`Odbij` na `WAITING_APPROVAL`; revise ima zaseban dijalog razloga | Ne dodavati odobrenje u revise dijalog; prikazati API grešku `NEEDS_APPROVAL` kroz postojeći alert |
| M9 servisni nalog | Postojeći servisni unos može označiti `origin: FAULT` | Sakriti/odbiti izbor neodobrenog kvara; bez novog vizuelnog obrasca bez `UI-ODOBRENJE` |

Skriveno dugme nije sigurnosna kontrola. Direktni API zahtjev, M9 servis i DB trigger moraju provoditi istu granicu.

## 5. Preostala koordinacija

- Prethodna vlasnikova potvrda politike ispod praga i `>=` ostaje u §2.2; D-045 odobrava samo P1/P3, a P2 ostaje van implementacije do vlasnikove odluke.
- M9 je označen u inventaru/kodu, dok spec 05 §1.6.25 kaže Modul 8; neslaganje ostaje u `00-VEZE.md`, bez širenja ovog audita.
- Ranije tačke 1–7 o istoj klasi greške na susjednim rutama ostaju na snazi; prije zatvaranja plana prenijeti postojeće kriterije/testove bez preformulisanja ili odbacivanja.

D-045 scope: samo P1 (M05-F001/F002) i P3; P2 (M05-F003) nije odobren dok vlasnik ne odluči. Bez ostalih M5 površina i M7.
