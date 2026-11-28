# Modul 4 — Radnici (kadrovska evidencija): statički audit

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Pregledani kodni baseline:** `e7a37910a9c0a651d3d77a059592d755330b399c` · **HEAD prije M4 artefakata:** `c0f04ea02283d1e3e901864dde29a4c3ff3fe515`

**Normativni izvori:** [zaključana specifikacija 04](../../specs/04-radnici.md), [specifikacija 02 — obaveze i retencija](../../specs/02-obaveze-s-rokom.md), [PRAVILA.md](../PRAVILA.md).

**Status:** samo statički pregled/trijaža. Sve težine su preporučeni kandidati, ne konačna vlasnička dispozicija niti potvrđena runtime greška. Nije zabilježena posebna M4 vlasnička odluka. Specifikacije nisu mijenjane.

## Opseg i dokazni standard

Pregledani su M4 web/API/UI, servisi radnika i opreme, zajednički import i obligation tokovi, relevantne domenske provjere, migracije/grants/RLS, purge worker i postojeći testni ankeri. Mobilna aplikacija nije pregledana, dizajnirana, mijenjana ni testirana. Fajl testa/migracije dokazuje samo prisustvo u stablu — ne izvršavanje, primjenu na ciljnoj bazi, deploy ili ponašanje uživo.

Nisu pokrenuti testovi, typecheck, lint, build, DB/preflight, deploy ni pilot. Poslovni kod i zaključane specifikacije 02/04 nisu mijenjani. Stablo `v2/apps` i `v2/packages` je na početku pregleda odgovaralo kodnom baselineu iz zaglavlja.

## Sažetak

M4 ima prisutne liste/karticu, CRUD radnika, prava i godišnji, historiju satnica, zaduženja, offboarding, import, obaveze, PPE template API i server izdavanje. Statički su vidljive i važne kontrole: osjetljiva polja profila se rediguju bez prava i čitanje se ACCESS-auditira; historija satnica se ne prepisuje; podaci su tenant-scopovani u pregledanim servisima; offboarding radi u `withCompany` transakciji.

Glavni kandidati za trijažu su: lista radnika bez session-scope filtera; dvosmislen sparse PATCH; nepotpuna `worker_history`; bulk ponašanje suprotno „sve ili ništa“; offboarding koji može pasti na historijskom workday guardu i ne gasi membership u svakoj putanji; retencija osjetljivih priloga bez fallbacka na deaktivaciju; nepotpuna foto i OZO-šablon integracija; neprimijenjen supervisor fallback; uvoz nadređenog koji može postati NULL; i nepovezane vozačke kategorije/haul upozorenje.

## Privremeni nalazi

### M4-01 · Lista radnika ne primjenjuje actor/session scope

**Kandidat S1 — privatnost/opseg, nije cross-tenant nalaz.** `GET /api/workers` provjerava `workers.view`, zatim zove `listWorkers(pool, companyId)` bez actor/scope konteksta (`v2/apps/web/src/app/api/workers/route.ts:15-20`). `listWorkers()` izvršava `WORKER_SELECT` s uslovom samo `w.company_id = $1` (`v2/apps/web/src/server/equipment-service.ts:148-185`); vraćeni su i kontaktni/poslovni podaci. `workers.view` imaju OWNER/ADMIN/PROJECT_MANAGER/SITE_SUPERVISOR (`permissions.ts:132-140`). Nasuprot tome, profilni tok koristi `workerVisible()` za `COMPANY`/`SELF`/`PROJECTS` (`worker-service.ts:30-40, 153`). Tenant filter je prisutan, ali uski membership scope nije proslijeđen u listu.

**Acceptance nakon odobrenja:** matrix OWNER/ADMIN, PM/šef i `COMPANY`/`PROJECTS`/`SELF`; lista i detail ne otkrivaju više nego odobreni M4 opseg, dok je eksplicitno firmno čitanje sačuvano. Vlasnik treba potvrditi M4 pravilo za PM/šefa i da li se vidljivost veže za današnju ili historijsku dodjelu. Postojeći `scope-roles.integration.test.ts` pokriva projekte/rokove, ne M4 listu; nije pokrenut.

### M4-02 · `PATCH /api/workers/:id` prima partial ugovor, ali servis nije partial

**Kandidat S2 — API ugovor/podatkovni integritet.** Ruta radi `WorkerInput.partial().safeParse()` (`v2/apps/web/src/app/api/workers/[id]/route.ts:11-26`). `validateWorkerInput()` ipak traži ime, prezime i datum početka; izostavljeni telefon/email/posao/ekipa/nadređeni postaju `null`, angažman dobija `PERMANENT` (`equipment-service.ts:102-145`). `updateWorker()` potom prepisuje sva osnovna polja (`:241-298`). Sadašnja `worker-form.tsx` šalje punu formu (`v2/apps/web/src/app/ured/radnici/worker-form.tsx:48-59, 97-105`), pa nalaz cilja API ugovor i druge klijente, ne tvrdi da UI forma šalje partial.

**Acceptance nakon odobrenja:** patch jednog polja čuva sva izostavljena polja; eksplicitni `null` čisti samo nullable polje; izostavljeno obavezno polje se uzima iz postojećeg reda i validira kao spojeni zapis; nevažeći spojeni zapis ne mijenja ništa.

### M4-03 · `worker_history` ne pokriva sve specifikacijom tražene promjene

**Kandidat S2 — vremenska linija/audit usklađenost.** M4 §1.7.27 traži historiju za angažman, ekipu, nadređenog, posao, obrazovanje, `is_active`, `ended_at` i sve promjene satnica. Profilni `patchWorkerProfile()` upisuje promijenjena polja u `worker_history` (`v2/apps/web/src/server/worker-service.ts:224-318`), ali osnovni `updateWorker()` i `setWorkerActive()` rade UPDATE + audit bez history reda (`v2/apps/web/src/server/equipment-service.ts:241-326`). `addRate()`/`closeRate()` auditiraju promjenu, bez `worker_history` upisa (`worker-service.ts:409-506, 510-550`); `bulkWorkers()` mijenja ekipu/nadređenog ili stopu bez history reda (`:1244-1317`). Offboarding upisuje `endedAt`, ali ne i zasebno `is_active` (`:1149-1159`). DB grant za `worker_history` je SELECT/INSERT, što podržava append-only obrazac (`v2/packages/db/bootstrap/grants.sql:84-89`).

**Acceptance nakon odobrenja:** za svaki propisani field i svaki single/bulk/offboard/rate put, jedna transakcija čuva audit i tačne old/new history redove; greška rollbacka ne ostavlja samo jedan sloj. Testirati i da se osjetljiva polja ne kopiraju neovlašteno u istoriju.

### M4-04 · Bulk radnja namjerno primjenjuje djelimičan uspjeh

**Kandidat S1 — izmjena radnika/satnice u grupi.** Spec 04 §1.8.29-30 traži jednu transakciju i „jedna greška = 0 izmjena“. `bulkWorkers()` izričito kaže da nije „sve ili ništa“ i nastavlja nakon nepostojećeg/neaktivnog radnika ili nevažećeg nadređenog/stope (`v2/apps/web/src/server/worker-service.ts:1195-1200, 1223-1317`). HTTP odgovor vraća `updated` i `skipped` (`/api/workers/bulk/route.ts:11-25`), a `phase3.integration.test.ts:588-602` očekuje da se validni radnik ažurira dok se neaktivni preskoči. To je statički dokaz razlike prema zaključanoj specifikaciji; test nije pokrenut.

**Acceptance nakon odobrenja:** jedna nevažeća stavka, preklapajuća stopa ili neaktivan target ostavlja svih N radnika i satnica nepromijenjenim; odgovor može navesti greške, ali nema djelimičnog commita. Ako se želi drugačiji poslovni ugovor, prvo tražiti vlasničku izmjenu zaključane specifikacije.

### M4-05 · Offboarding poništava dodjele koje DB guard može odbiti zbog historijskog rada

**Kandidat S1 — ključni odlazak.** `offboardWorker()` poništava svaku aktivnu dodjelu radnika koja prelazi `endedAt` (`v2/apps/web/src/server/worker-service.ts:1116-1123`). Guard u `20261110130000_r3_assignment_history_guard/migration.sql:118-137` odbija `voided_at` ako u periodu dodjele postoji workday za tog radnika (`PROJECT_ASSIGNMENT_HAS_WORKDAYS`). Kako je offboarding jedna transakcija, DB izuzetak može oboriti i povrat/otpis opreme, sesije i prestanak radnika. Postojeći uspješni slučaj `phase3.integration.test.ts:556-585` ne seed-a workday za tog radnika; ne dokazuje konfliktni slučaj niti primjenu guard migracije na ciljnoj bazi.

**Acceptance nakon odobrenja:** aktivna dodjela s jednim ili više historijskih workday-a unutar perioda; odlazak na raniji i kasniji datum; sačuvati historijski rad i prekinuti buduću raspoloživost bez zaobilaženja DB zaštite. Uspjeh/odbijanje mora biti typed, transakcijski i testiran uz konkretni assignment history model.

### M4-06 · Offboarding/account deactivation nema jedinstvenu company-membership granicu

**Kandidat S1 — pristup nakon odlaska.** Spec 04 §1.6.24 traži deaktivaciju `users` i `memberships` i opoziv svih sesija. Kod opoziva sesije i `users.is_active=false` radi samo kad `worker.user_id` postoji i `keepUserAccount` nije postavljen (`v2/apps/web/src/server/worker-service.ts:1125-1139`); membership update se ne vidi u ovoj putanji. `WorkerOffboardInput` dopušta `keepUserAccount` i opisuje zadržavanje naloga (`v2/packages/contracts/src/schemas.ts:3095-3109`), a taj flag preskače i opoziv sesija. Auth kasnije traži aktivne membership i user redove (`v2/apps/web/src/server/tenant-context.ts:135-148`). Odvojeni `PATCH /api/workers/:id/active`/`setWorkerActive()` mijenja samo `workers.is_active` i audit (`equipment-service.ts:301-326`), bez offboarding koraka. Razlika može biti namjerna za pauzu ili prelazak između firmi; politika nije potvrđena.

**Acceptance nakon odobrenja:** odlazak uvijek prekida membership i sesije u firmi koja se napušta; zadržavanje globalnog naloga ne daje pristup toj firmi niti gasi drugi odobreni membership. Posebno testirati `keepUserAccount` true/false, više firmi, ponovnu aktivaciju i zasebni `setWorkerActive` tok. Vlasnik treba potvrditi je li jednostavna deaktivacija različita od prestanka radnog odnosa.

### M4-07 · Retencija osjetljivih priloga ne koristi deaktivaciju kao fallback

**Kandidat S1 — privatnost/retencija.** M2 §1.5.31 određuje 24 mjeseca od `ended_at`, ili od deaktivacije kad ga nema. `findPurgeCandidates()` traži osjetljivom obavezi vezan prilog samo kad `w.ended_at IS NOT NULL` i stariji je od 24 mjeseca (`v2/apps/worker/src/attachments-purge.ts:68-83`); `setWorkerActive(false)` ne postavlja `ended_at` (`equipment-service.ts:301-326`). Takav deaktiviran radnik zato nema vidljiv retencijski početak u ovom upitu. Nakon uklanjanja objekta job postavlja `attachments.status='deleted'`, ne fizički briše red (`attachments-purge.ts:117-143`), iako tekst M2 govori o brisanju objekta i reda; aplikacijski grant za `attachments` nema DELETE (`grants.sql:89`). To je i policy/ACL pitanje, ne dokaz da je job izvršen.

**Acceptance nakon odobrenja:** testirati rok od `ended_at` i fallback datum deaktivacije, dan prije/na/poslije roka, audit bez sadržaja, ponovni prolaz i neuspjelo brisanje objekta. Vlasnik treba razriješiti je li nakon purgea obavezno fizički obrisati red ili prihvatiti tombstone uz ograničeni DB purge. Trenutni worker testni anker pokriva stari `pending` upload (`company-ids.integration.test.ts:72-81`), ne osjetljive worker priloge.

### M4-08 · Fotografija profila nije povezana s attachment lifecycle-om

**Kandidat S2 — nedostajući tok/zaštita objekta.** Spec 04 §1.1.6/§3 traži upload kroz attachment servis, do 5 MB, `image/*`, te `POST /api/workers/:id/photo`. Pregledane `/api/workers/**` rute nemaju `/photo`; `WorkerProfilePatch` ipak prima `photoObjectKey` (`v2/packages/contracts/src/schemas.ts:2941-2958`), a `COLUMN_FOR`/`patchWorkerProfile()` ga direktno upisuju (`v2/apps/web/src/server/worker-service.ts:51-65, 267-305`). `AttachmentEntityType` i `ATTACHMENT_ACCESS` nemaju `WORKER` (`v2/packages/domain/src/attachments.ts:22-30`; `v2/apps/web/src/server/attachment-access.ts:28-58`). Statički to ne dokazuje da se tuđi fajl može pročitati; pokazuje da propisani upload/ownership tok nije prisutan u pregledanim putanjama.

**Acceptance nakon odobrenja:** samo radnički upload tok može dodati ključ; provjera tenant-entiteta, stvarnih bajtova/MIME-a i 5 MB granice, kontrola čitanja/prikaza i brisanje/retencija; proizvoljan `photoObjectKey` u profile PATCH-u se odbija. Testirati cross-company ID/key.

### M4-09 · Kreiranje obaveze radnika ne bira `supervisor_id` kao podrazumijevanog odgovornog

**Kandidat S1 — vlasništvo nad rokovima.** M4 §1.6.26 traži nadređenog kao podrazumijevanog ako nema eksplicitnog odgovornog. `createObligation()` dopušta odgovornu osobu samo iz inputa, a izostanak sprema kao NULL (`v2/apps/web/src/server/obligation-service.ts:757-785`). „Kreiraj nedostajuće“ podrazumijeva actor-a (`obligation-requirement-service.ts:553-567`), a import podrazumijeva actor-a (`obligation-import-service.ts:450-457, 491-507`). `workers.supervisor_id` je radnički ID, dok je `obligations.responsible_user_id` korisnički ID; M2 §1.4.22 ne definiše mapiranje niti šta raditi ako nadređeni nema aktivan nalog.

**Acceptance nakon odobrenja:** direktno kreiranje, missing-create, import i zamjena: eksplicitni odgovorni uvijek pobjeđuje; inače se koristi povezani aktivni nalog nadređenog; slučaj bez naloga dobija eksplicitno odobren fallback/unassigned stanje, nikad tiho pogrešnog primaoca. Provjeriti membership u istoj firmi i obavještenja/rokove.

### M4-10 · Uvoz radnika može tiho izgubiti nadređenog iz istog fajla

**Kandidat S2 — integritet referenci pri importu.** `loadSupervisorIndex()` učitava samo već postojeće aktivne radnike prije insert petlje (`v2/apps/web/src/server/import-service.ts:625-634`). `insertWorkerRow()` traži nadređenog samo u tom indeksu i ne nalazi ličnost dodanu kasnije iz istog workbooka; rezultat je `supervisor_id=NULL` (`:655-681`). Preview izlaže naziv nadređenog (`:321-332`), ali pregledani testni mapping izostavlja to polje (`v2/apps/web/src/server/import.integration.test.ts:39-52`), bez anker testa istog fajla/nerazriješenog imena.

**Acceptance nakon odobrenja:** supervisor iz postojeće firme, supervisor kao novi red u istom fajlu, nepodudaranje i dvosmisleno ime. Nerazriješena referenca mora biti prijavljena u previewu ili slijediti izričito odobren fallback; ne smije nestati tiho. Sačuvati postojeće pravilo da se radnik bez sigurnog ključa ne spaja automatski.

### M4-11 · PPE template API postoji, ali UI i `sizeRequired` tok nisu povezani

**Kandidat S2 — ključni OZO UX/validacija.** Backend prima `templateId` i pravi više zaduženja (`v2/apps/web/src/server/worker-service.ts:767-823`), a template CRUD rute postoje (`v2/apps/web/src/app/api/ppe-templates/route.ts`, `[id]/route.ts`). Pregledani `IssuanceDialog` traži samo pojedinačni naziv/veličinu/datum i ne bira šablon (`v2/apps/web/src/app/ured/radnici/[id]/worker-dialogs.tsx:90-119`). Schema zahtijeva `itemName` i kad je `templateId` zadat (`schemas.ts:3043-3055`). Za stavke sa `sizeRequired`, servis upisuje istu opcionu `input.size` ili NULL; ne odbija nedostajuću veličinu (`worker-service.ts:801-808`). DB guard provjerava array/object/neprazan `name`, ne sve ugovorene `quantity`/`sizeRequired` vrijednosti (`20261124140000_f3_1_workdays_workers/migration.sql:424-470`). Spec §4 traži i ekran postavki šablona; nije pronađen u pregledanoj radničkoj UI putanji. Ovi statički nalazi ne potvrđuju ponašanje ciljane baze.

**Acceptance nakon odobrenja:** UI administrira šablone; issuance može biti ili pojedinačna stavka ili šablon; šablon izdaje sve stavke atomarno; svaka obavezna veličina se traži po stavci i validira; testirati nevažeći template, količinu, veličinu, povrat svake stavke i tenant izolaciju. Uskladiti DB guard s prihvaćenom ugovornom validacijom ili dokumentovati zašto je API sloj dovoljan.

### M4-12 · Vozačke kategorije nisu uvezane s upozorenjem pri turi

**Kandidat S2 — nedostaje propisano upozorenje; blokada nije cilj.** Spec 04 §1.5.23 traži `driving_categories` u `canUseEntity` za `drive_vehicle`, kao upozorenje, ne blokadu. `USAGE_ACTIONS` ne sadrži `drive_vehicle` (`v2/packages/domain/src/can-use-entity.ts:29-45`); `loadSignals()` ne čita kategorije radnika (`v2/apps/web/src/server/usage-service.ts:49-113`). Pregledani haul tok provjerava da vozač postoji/aktivan i opseg, ne kategoriju (`v2/apps/web/src/server/haul-service.ts:103-128`). Domena već poznaje `CATEGORY` signal kao warning-only (`can-use-entity.ts:54-72, 131-145`), ali u pregledanom M4→haul toku nije nađen njegov writer.

**Acceptance nakon odobrenja:** radnik s odgovarajućom kategorijom nema upozorenje; bez/pogrešna kategorija dobija vidljiv warning, a tura ostaje dopuštena; istekla vozačka-dozvola kao M2 obligation ostaje zaseban signal koji može blokirati `haul`. Provjeriti web/servisni odgovor i tenant scope.

## Statički prisutne kontrole i granice

- Osjetljivi profil vraća `sensitive: null` bez prava, a privilegovano čitanje piše `worker.sensitive_viewed` s `retentionClass: ACCESS` (`worker-service.ts:153-214`); anker je `phase3.integration.test.ts:489-532`.
- `worker_rates` ima posebne role, historijske redove i DB zaštitu od preklapanja/izmjene iznosa; `worker_history` i rate tabele imaju ograničene grantove (`permissions.ts:140-151`; `grants.sql:84-89`; F3 migration `:1-100, 478-523`). To su statički artefakti, ne potvrda primjene/prolaza.
- `offboardWorker()` vraćanje/otpis opreme, dodjele, obaveze i radnika obrađuje u jednom `withCompany` callbacku; osnovni pozitivan/aktivan-issuance test postoji u `phase3.integration.test.ts:535-585`. Race, membership, assignment-workday i retencija grane nisu potvrđene.
- Testni ankeri: `phase3.integration.test.ts`, `scope-roles.integration.test.ts`, `import.integration.test.ts`, `equipment-isolation.integration.test.ts`, `company-ids.integration.test.ts`, UI `workers-client.test.tsx` i `worker-detail-client.test.tsx`. Nijedan test nije pokrenut.

## Vlasnička trijaža koja još treba

1. Efektivni M4 worker-list scope za PM/šefa i historical-vs-current assignment.
2. Offboarding naspram assignment workday guarda; membership/sessions kada se zadržava globalni nalog; značenje zasebnog `setWorkerActive`.
3. Retencijski datum za deaktivaciju bez `ended_at` i fizičko brisanje attachment reda naspram tombstonea.
4. Supervisor bez naloga, nerazriješen import supervisor i odgovorni fallback.
5. PPE UI/veličine i razina DB validacije; prijedlog novog obrasca/ekrana prvo traži `UI-ODOBRENJE` po `PRAVILA.md`.

Nijedan kandidat nije runtime potvrđen. Poslovni kod ostaje netaknut do **`KREĆEMO U KODIRANJE: 4`**.
