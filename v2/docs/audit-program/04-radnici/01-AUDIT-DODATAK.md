# M04 — Dodatak: detaljni statički dokazi

**Snimak:** 2026-11-27 · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c` · **Glavni audit:** [01-AUDIT.md](01-AUDIT.md).

Samo web/API, povezani server/shared packages, migracije/grants/RLS, attachment worker i postojeći testni ankeri. Nema mobile pregleda niti izmjene koda/specifikacije. Fajlovi testova, DDL-a i grantova su statički dokazi prisustva, ne izvršavanja/primjene.

## M04-F001 — worker list scope

`GET /api/workers` traži `workers.view`, zatim poziva `listWorkers(pool, companyId)` bez actor/session scope argumenta (`v2/apps/web/src/app/api/workers/route.ts:15-20`). `listWorkers()` čita `WORKER_SELECT` po `w.company_id=$1` (`v2/apps/web/src/server/equipment-service.ts:148-185`). `workers.view` dopušta OWNER/ADMIN/PROJECT_MANAGER/SITE_SUPERVISOR (`permissions.ts:132-140`).

Odvojeni `getWorkerProfile()` poziva `workerVisible()` i obrađuje COMPANY/SELF/PROJECTS (`worker-service.ts:30-40,153`). Tenant filter postoji na listi; statički razlika je M4 actor-scope filter, ne dokazan cross-tenant leak. M4 policy za PM/šefa i current-vs-historical assignment treba vlasničku potvrdu.

## M04-F002 — sparse PATCH ugovor

Route validira `WorkerInput.partial()` (`v2/apps/web/src/app/api/workers/[id]/route.ts:11-26`). `validateWorkerInput()` nakon toga traži first/last name/hiredAt, pretvara nedostajuće phone/email/job/team/supervisor u `null` i postavlja fallback engagement (`equipment-service.ts:103-145`). `updateWorker()` zatim upisuje sva osnovna polja, ne samo poslata (`:241-298`).

Pregledani web `WorkerForm` trenutno šalje pun payload (`v2/apps/web/src/app/ured/radnici/worker-form.tsx:48-59,97-105`), pa nije dokaz da UI sada gubi polja. API schema ipak obećava partial shape drugim caller-ima; sparse/null/invalid merge scenariji nisu u postojećim ankerima.

## M04-F003 — worker history coverage

`patchWorkerProfile()` piše `worker_history` za promijenjena profilna polja u istoj write transakciji (`v2/apps/web/src/server/worker-service.ts:224-318`). Osnovni `updateWorker()` i `setWorkerActive()` rade update/audit bez `worker_history` (`v2/apps/web/src/server/equipment-service.ts:241-326`). `addRate()`/`closeRate()` auditiraju valid rate promjene, ali ne dopunjavaju `worker_history` (`worker-service.ts:409-550`).

`bulkWorkers()` mijenja team/supervisor/rate bez history reda (`worker-service.ts:1244-1317`). Offboard mijenja `ended_at/is_active`, ali ne piše zasebne history entries za svako propisano polje (`:1149-1159`). `worker_history` grants su SELECT/INSERT (`v2/packages/db/bootstrap/grants.sql:84-89`), u skladu s append-only smjerom, ali ne dokazuju pokriće svih aplikacijskih writer-a.

## M04-F004 — bulk partial success

`bulkWorkers()` komentar i control flow namjerno vraćaju `updated`/`skipped`, nastavljajući poslije nepostojećeg/neaktivnog radnika, invalid supervisor-a ili rate greške (`v2/apps/web/src/server/worker-service.ts:1195-1200,1223-1317`). Route vraća taj rezultat (`v2/apps/web/src/app/api/workers/bulk/route.ts:11-25`).

Postojeći `phase3.integration.test.ts` anker na linijama 588-602 očekuje `updated=1`, `skipped=1` za mješovitu listu. Zaključana spec 04 §1.8.29-30 kaže all-or-nothing; test dokazuje postojeće djelimično ponašanje samo kao test body, nije prolazni rezultat.

## M04-F005 — offboard i assignment history guard

`offboardWorker()` postavlja `voided_at` za aktivne assignments s datumom kraja nakon/na `endedAt` (`v2/apps/web/src/server/worker-service.ts:1116-1123`). R3 DB trigger odbija void kada postoji workday u assignment efektivnom periodu (`v2/packages/db/migrations/20261110130000_r3_assignment_history_guard/migration.sql:118-137`, error `PROJECT_ASSIGNMENT_HAS_WORKDAYS`).

Offboard se izvršava transakciono, pa trigger exception može vratiti i opremu, worker status i povezane promjene. Pozitivan test anker `phase3.integration.test.ts:556-585` ne seed-a workday unutar assignment intervala. Tačan update/end-date put mora sačuvati historijski assignment i workday; audit ne odobrava guard zaobilaženje.

## M04-F006 — nalog, membership i sesije

Offboard sesije i `users.is_active` mijenja samo kad je `worker.user_id` vezan i `keepUserAccount` nije true (`v2/apps/web/src/server/worker-service.ts:1125-1139`). Input schema dopušta `keepUserAccount` (`v2/packages/contracts/src/schemas.ts:3095-3109`). U pregledanoj offboard transakciji nije nađen `memberships.is_active` update; zasebni `setWorkerActive()` mijenja `workers.is_active` + audit (`equipment-service.ts:301-326`).

Auth context zahtijeva aktivan user i aktivno membership (`v2/apps/web/src/server/tenant-context.ts:135-148`). Zato su globalni nalog, firmni membership, refresh/session opoziv i privremena worker deaktivacija odvojeni policy-ju; audit ne zaključuje šta je namjerno bez vlasničke odluke.

## M04-F007 — sensitive attachment retention

M2 fallback pravilo uključuje `ended_at` ili deaktivaciju kad nema njega. Worker purge upit veže sensitive obligation attachment kandidata samo uz worker `ended_at IS NOT NULL` i stariji period (`v2/apps/worker/src/attachments-purge.ts:68-83`). `setWorkerActive(false)` ne postavlja `ended_at` (`v2/apps/web/src/server/equipment-service.ts:301-326`).

Nakon object-storage delete, worker upisuje `attachments.status='deleted'`, ne briše metadata row (`attachments-purge.ts:117-143`). Bootstrap `gradix_app` attachment grant nema DELETE (`v2/packages/db/bootstrap/grants.sql:89`). Worker integration test pokriva pending upload retry (`v2/apps/worker/src/company-ids.integration.test.ts:72-81`), ne sensitive worker obligation expiration. Ne zaključuje se da je job izvršen.

## M04-F008 — photo key i attachment ownership

Pregledanim `/api/workers/**` rutama nije pronađena `POST /api/workers/:id/photo`. `WorkerProfilePatch` dopušta `photoObjectKey` (`v2/packages/contracts/src/schemas.ts:2941-2958`); `COLUMN_FOR` i `patchWorkerProfile()` upisuju tu vrijednost (`v2/apps/web/src/server/worker-service.ts:51-65,267-305`). `AttachmentEntityType` nema `WORKER` (`v2/packages/domain/src/attachments.ts:22-30`) a `ATTACHMENT_ACCESS` nema worker grant (`v2/apps/web/src/server/attachment-access.ts:28-58`).

To je nedostajući integracijski/ownership tok u pregledanom kodu; samo po sebi ne dokazuje da raw key može biti javno pročitan. Upload MIME/bajtova/5 MB, worker relation, safe read/replace/delete i cross-company key testovi nisu nađeni.

## M04-F009 — supervisor kao responsible user

`workers.supervisor_id` referencira worker ID; `obligations.responsible_user_id` je user ID. `createObligation()` može uzeti responsible user input, ali kad je izostavljen snima NULL (`v2/apps/web/src/server/obligation-service.ts:757-785`). Missing-create podrazumijeva actor (`obligation-requirement-service.ts:553-567`), a import putanja takođe koristi actor kada responsible nije zadan (`v2/apps/web/src/server/obligation-import-service.ts:450-457,491-507`).

U pregledanim writer-ima nije nađen supervisor→`workers.user_id` fallback. Mapping mora provjeriti active membership i ponašanje supervisor-a bez naloga; ne može se zaključiti iz same numeric/string kolone.

## M04-F010 — supervisor iz istog import workbooka

`loadSupervisorIndex()` čita ranije postojeće aktivne radnike prije `insertWorkerRow()` iteracije (`v2/apps/web/src/server/import-service.ts:625-634,655-681`). Novo lice koje je supervisor i dolazi kasnije u istom workbooku nije u početnom indeksu; lookup može dati NULL. Preview prikazuje supervisor ime (`:321-332`), ali test mapping u `import.integration.test.ts:39-52` izostavlja supervisor polje.

Postojeći worker import testovi pokrivaju duplicates/row validation, ne same-file parent, unmatched ili ambiguous supervisor reference. Nije pokrenut import test.

## M04-F011 — PPE template i required size

Service prima `templateId` i izdaje skup stavki (`v2/apps/web/src/server/worker-service.ts:767-823`); template CRUD API postoji (`v2/apps/web/src/app/api/ppe-templates/route.ts`, `[id]/route.ts`). Pregledani `IssuanceDialog` je single-item i nema template picker (`v2/apps/web/src/app/ured/radnici/[id]/worker-dialogs.tsx:90-119`). `WorkerIssuanceInput` traži itemName i uz templateId (`v2/packages/contracts/src/schemas.ts:3043-3055`).

`sizeRequired` je u template JSON-u, ali issuance path kopira opcionu jednu `input.size` vrijednost i ne odbija nedostajuću obaveznu veličinu (`worker-service.ts:801-808`). DDL trigger validira da JSON items sadrže name, ne kompletnu količinu/required-size semantiku (`v2/packages/db/migrations/20261124140000_f3_1_workdays_workers/migration.sql:424-470`). U pregledanoj worker UI putanji nije pronađen spec §4 postavki template ekran.

## M04-F012 — vozačka kategorija warning

`USAGE_ACTIONS` nema `drive_vehicle` (`v2/packages/domain/src/can-use-entity.ts:29-45`). Domain `CATEGORY` signal je warning-only (`:54-72,131-145`), ali `usage-service.loadSignals()` ne čita `workers.driving_categories` (`v2/apps/web/src/server/usage-service.ts:49-113`). Haul create provjerava driver existence/status/scope, ne worker category (`v2/apps/web/src/server/haul-service.ts:103-128`).

Isteka vozačke-dozvole kao M2 obligation je drugi signal i druga odluka; M4 category writer ne smije tiho zamijeniti M2 blocker.

## Pozitivne kontrole i dokazni limiti

- `getWorkerProfile()` rediguje sensitive payload bez dozvole; privileged access piše `ACCESS` event (`v2/apps/web/src/server/worker-service.ts:153-214`). Anker `phase3.integration.test.ts:487-532` postoji.
- `worker_rates` čuva nove redove, valid_to closure i overlap zaštite; pregledani rate writer ne mijenja historijski iznos (`worker-service.ts:409-550`; `v2/packages/db/migrations/20261124140000_f3_1_workdays_workers/migration.sql:478-523`).
- Worker, rates, issuances/history imaju tenant RLS/grant artefakte; `equipment-isolation.integration.test.ts` sadrži druge-firme radnik slučaj. Nije dokaz efektivnih privileges na target DB.
- Offboard je `withCompany` transakcija; pozitivan i active issuance test postoji, ali conflict/race/membership/retention varijante nisu pokrivene.
- Tačni `it()` path/title ankeri i COVERED uzorak nalaze se u `04-MATRICA.md`. Nijedan nije pokrenut; bez typecheck/build/preflight/DB probe/deploy/pilot.
