# M05 — Kvarovi: ciljni dizajn odobrenja

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 05](../../specs/05-mehanizacija.md), `ODLUKE.md` (D-040), [RULES](../RULES.md).

**Status:** Baseline: [CI 48839351081](https://github.com/mudzy992/gradix/actions/runs/48839351081), SHA `ba84fb711281d024073d568c93a3646f8a6b262a`; [MinIO 48839351091](https://github.com/mudzy992/gradix/actions/runs/48839351091) uspješan.
Ovaj follow-up pokriva P1/P3 i samo odobreni Option A za dvije P2 greške iz [CI 48957421574](https://github.com/mudzy992/gradix/actions/runs/48957421574): create/sync ispod praga postavlja `APPROVED`; `revise` nikad ne odobrava; prag ostaje `>=`. Bez ostalih M5/M7. M9 handoff je ograničen na kvar→nalog ([00-VEZE.md](../00-VEZE.md)).

**Vlasnikova izjava (potvrda u ovom razgovoru):** create/sync ispod praga odmah postavlja `APPROVED`; `revise` nikad ne postavlja `APPROVED`; jednak prag koristi `>=` i traži OWNER/ADMIN odobrenje. `ODLUKE.md` nije mijenjan.

## 1. Cilj i granice

Ovaj dizajn zatvara bypass `revise → APPROVED` za kvar iznad praga i sprečava servisni nalog prije odobrenja. Vlasnik odobrava kroz `machines.fault.approve`; servisni nalog nastaje samo nakon tog toka. Ostatak M5, uključujući sate, gorivo, ture i kalendare, nije predmet ovog dizajna.

M9 je vlasnik `/api/service-orders/**` i `service_orders`; M5 je vlasnik kvara i `machine_faults`. Izmjena M9 se planira samo kao obavezna granica ovog toka, ne kao audit cijelog M9.

### 1.1 Etapa A — statički inventar upisnih puteva

Mapa upisnih puteva; crveni baseline je u §1.2, a P1 zaštita i uski Option A P2 cilj označeni su u relevantnim redovima. M9 je ograničen na kvar→servisni nalog.

| Putanja/upis | Rola / DB principal | Trenutni status i veza naloga |
|---|---|---|
| `POST /api/machine-faults` → `createMachineFault` | `machines.fault.create`: OWNER, ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, MACHINE_OPERATOR, MECHANIC | Bez iznosa → `OPEN`; poznat iznos < prag → `APPROVED`; `>=` → `WAITING_APPROVAL` + OPEN zahtjev. Trigger otvara nalog na `APPROVED`. |
| `POST /api/machine-faults/:id/revise` → `reviseMachineFault` | `machines.fault.revise`: OWNER, ADMIN, PROJECT_MANAGER, MECHANIC | `APPROVED` vraća FORBIDDEN/`NEEDS_APPROVAL` prije UPDATE-a i revision upisa; approve je zasebna ruta. |
| `POST /api/machine-faults/:id/approve` / `reject` → `decide` | `machines.fault.approve`: OWNER, ADMIN | Approve traži `WAITING_APPROVAL` + OPEN zahtjev; prvo odobri zahtjev, zatim fault → `APPROVED` i trigger otvori nalog. Reject → zahtjev `REJECTED`, fault `CANCELLED`; cancel trigger gasi nalog ako postoji. |
| `POST /api/sync/push` `machine_fault` → `applyFaultSyncItem` | Stavka: MACHINE_OPERATOR ili MECHANIC; širi push guard ne mijenja item-role provjeru | Create-only; poznat iznos < prag → `APPROVED`; `>=` → `WAITING_APPROVAL` + zahtjev, bez iznosa → `OPEN`; nema revise putanje. |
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
[CI 48957421574] na `71d186a` imao je dvije Option A greške: create/sync je bio `OPEN`/0 umjesto očekivanog `APPROVED`/1. [MinIO 48957421591] je uspješan. Follow-up mijenja zajednički initial-status helper, ne test expectatione.
[CI 48990199949] na `b5c5a66` pao je na F8 cross-tenant testu: approved-fault fixture je automatski otvorio dva naloga firme B. Log/artifact retrieval završio je `EOF`; fixture je izolovan u `24b3b3c`.
[CI 48991095071] na `24b3b3c` prošao je cijeli verify, uključujući DB integracije, E2E `@smoke`/`@deep`, a11y i preflight; [MinIO 48991095070] je uspješan. Option A assertions su neizmijenjene i CI je zelen.
[CI 48984398588] je ručno pokrenuo 20 mjerenja na `71d186a`: 5 shardova, svi 0/4; OWNER/ADMIN anotacije navode `pageerror: Minified React error #418` u `smoke.spec.ts:93`. Log `EOF`, bez artefakata; to nije dijagnoza uzroka.
Kasniji CI `48991095071` prošao je jedan `@smoke`/`@deep` E2E run, ali 20x stability nije ponovljen i #418 kod nije mijenjan. Lokalno 64 DB testa u pet fajlova `skipped` bez DB URL-ova.

`git log --oneline -- <fajl>` vraća `ba84fb7 test(m05): add approval and service-order regression tests` za svaki fajl ispod; commit je prethodio ovoj frazi.
- `machine-fault.integration.test.ts`: revise i fault DB INSERT/UPDATE guard testovi padaju (`expected 200 to be 403`; `expected undefined to be truthy`).
- `f8-service-orders.integration.test.ts`: baseline M9 API/DB OPEN-fault guardi padaju; dodani su API i DB INSERT/UPDATE testovi za approved link mismatch po tenant-u, mašini i projektu. DB suite lokalno `skipped` bez URL-ova.
- `phase4.integration.test.ts` i `equipment-scope.integration.test.ts`: postojeći P2 assertions ostaju `APPROVED`/1, neizmijenjeni; oba prolaze u CI `48991095071`. Lokalno su DB suite-i `skipped` bez URL-ova.
- `mehanizacija-deep.spec.ts`: P3 revise/M9/OWNER/ADMIN scenariji su u `ba84fb7`; bili su preskočeni nakon ranijeg CI pada, a kasnije su prošli u CI `48991095071` jednom (`@deep`).

| Nalaz | Regresioni test | Baseline izlaz | Minimalna ispravka | Zeleni izlaz koji treba dokazati |
|---|---|---|---|---|
| M05-F001 | API revise: PM/MECH postavlja `APPROVED` iznad praga; DB INSERT/UPDATE bez odobrenog zahtjeva. | [CI 48839351081] revise: `expected 200 to be 403`; DB INSERT/UPDATE guard: `expected undefined to be truthy`. | Revise vraća FORBIDDEN/`NEEDS_APPROVAL`; DB štiti INSERT/UPDATE i prag `>=`. | 403 bez status/revision/nalog upisa; DB odbija. OWNER/ADMIN approve uspije. |
| M05-F002 | M9 POST `origin=FAULT` bez ID-a/neodobren kvar; DB INSERT/UPDATE sa nedostajućim, neodobrenim ili nepodudarnim fault linkom. | [CI 48839351081] M9 API za OPEN kvar: 200 (očekivano 403); service-order INSERT/UPDATE guard: `expected undefined to be truthy`. | `origin=FAULT` traži `faultId`; svaki ponuđeni link mora biti approved i podudarati tenant, mašinu i projekat; DB trigger provodi isto na INSERT/UPDATE. | API `FAULT_NOT_APPROVED` ili `NOT_FOUND`, bez dodatnog naloga/audita; DB odbija. M5 approve pravi tačno jedan nalog. |

**P3 E2E:** `v2/apps/web/e2e/mehanizacija-deep.spec.ts` (`@deep-mehanizacija`) pokriva revise, M9 OPEN reject i OWNER/ADMIN approve. CI 48839351081 ga je preskočio; CI `48991095071` kasnije je prošao E2E `@deep` jednom. Stability 20x nije ponovljen.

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

### 2.2 Iznos ispod praga i jednakost — Option A

Za ovaj follow-up odobren je samo Option A P2 iz dvije anotacije CI `48957421574`: create/sync sa poznatom procjenom strogo ispod praga odmah postavlja `APPROVED` i DB trigger otvara jedan servisni nalog; bez procjene kvar ostaje `OPEN`. `revise` nikad ne postavlja `APPROVED`, ni ispod praga.

Iznos jednak ili veći od praga ostaje `WAITING_APPROVAL` i zahtijeva OWNER/ADMIN tok. DB guard provjerava isti uključivi `>=` prag; ispod praga create/sync `APPROVED` ne pravi approval request. P2 nije širen na druge M5 površine.

### 2.3 Servisni nalog — M9 granica

`origin: FAULT` u M9 mora imati `faultId`; svaki proslijeđeni `faultId` mora biti odobren i odgovarati tenant-u, mašini i projektu. API i DB odbijaju vezu na neodobren kvar. Ovo ne mijenja druge M9 tokove; automatski trigger ostaje idempotentan po `company_id, fault_id`.

Spec 05 §1.6.25 kaže Modul 8, a inventar i sadašnji kod servisnih naloga su M9; broj modula ostaje zabilježen u `00-VEZE.md`, bez pretpostavke da su M8/M9 isti ownership.

## 3. API i DB zaštita

- U zajedničkom initial-status helperu: poznat iznos ispod praga → `APPROVED`; bez iznosa → `OPEN`; `>=` → `WAITING_APPROVAL` i approval request. Create i sync koriste isto pravilo.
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

- Option A P2 ostaje ograničen na dvije create/sync greške iz CI `48957421574`; bez drugih M5 površina i bez promjene `revise`.
- M9 je označen u inventaru/kodu, dok spec 05 §1.6.25 kaže Modul 8; neslaganje ostaje u `00-VEZE.md`, bez širenja ovog audita.
- Ranije tačke 1–7 o istoj klasi greške na susjednim rutama ostaju na snazi; prije zatvaranja plana prenijeti postojeće kriterije/testove bez preformulisanja ili odbacivanja.

Scope: P1 (M05-F001/F002), P3 i samo Option A P2 create/sync ispod praga; bez ostalih M5 površina i M7.
