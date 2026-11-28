# M03 — Dodatak: statički dokazni tragovi

**Snimak:** 2026-11-27 · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c` · **Glavni dokument:** [01-AUDIT.md](01-AUDIT.md).

Samo čitanje web/API putanja, relevantnih `packages`, migracija i workday/sync worker-a. Mobile, izmjene specifikacije, kodne promjene i runtime nisu u opsegu. Test fajlovi su pregledani kao ankeri, nisu izvršeni. Vlasničke odluke se vode u `../ODLUKE.md` (D-023–D-039); ovaj dokazni dodatak ih ne prepričava.

## M03-F001 — role/scope presjek

`permissions.ts:164-173` daje `workdays.view` OWNER/ADMIN/PROJECT_MANAGER/SITE_SUPERVISOR/ACCOUNTANT, a `workdays.week_decide` i `workdays.lock` OWNER/ADMIN/PROJECT_MANAGER. `workdayReviewScopeFor()` vraća assignment scope za PM/šefa (`workday-review.ts:39-51`). Membership promjena validira enum scope, ali nema role×scope matricu (`rbac-service.ts:102-176`).

`weekView()` filtrira po `actor.scope`; `COMPANY` bira radnike s `ended_at IS NULL` i sve dane (`workday-timer-service.ts:806-861`). API i sedmična stranica prosljeđuju `auth.ctx` (`api/workdays/week/route.ts:20-25`; `ured/radni-dani/sedmica/page.tsx:43-45`). `decideWeek()`/`lockWeek()` zahtijevaju `COMPANY`; prvo koristi role-derived assignment provjeru, drugo ažurira firmne confirmed dane bez zajedničkog R3 helpera (`workday-week-actions.ts:20-155`).

## M03-F002 — confirm, bulk i konkurentni writer-i

`confirmWorkday()` provjerava dan, week status, scope, OPEN conflict i OPEN segment; `viewerWorkerId` se ne poredi sa `day.worker_id` (`workday-approval.ts:90-157`). Conflict query se veže preko `work_entry_id`, pa workday entity-conflict bez takvog linka nije vidljivo obuhvaćen (`:135-147`).

`bulkConfirm()` čita `approval_status`, ne day/week status ili OPEN conflict/segment; nema self-check; UPDATE nije uslovljen prethodnim statusom i nema vidljiv row lock (`workday-timer-service.ts:959-1040`).

Scope `COMPANY` prolazi `scopedDayAllowed()` bez assignment provjere; scope-check promašaji se preskaču (`:39-47,969-1003`). `workdays.status` ima DRAFT default, dok odobrenje migracija zasebno postavlja `approval_status` default (`r4_workday_core/migration.sql:8-18`; `r4b_approval/migration.sql:4-7`).

Pojedinačno/grupno knjiženje zove `bookWorkdayCost()` u istoj `withCompany` transakciji; troškovni writer bira zatvorene ACTIVE WORK segmente (`cost-entry-service.ts:350-425`). Atomski commit ne dokazuje da je preflight serijalizovan. `withCompany()` koristi `BEGIN` bez eksplicitnog isolation levela (`packages/db/src/tenant.ts:77-81`).

## M03-F003/004/012 — timer, datum, skew i retry

Timer traži zadnji OPEN segment po firmi/radniku, ne po datumu; `start`/`resume` odbija postojeći WORK (`workday-timer-service.ts:400-415`). `pause`/`finish` mogu zatvoriti taj stari segment, a header version se mijenja za zahtjevni `dayId` (`:490-533`). F3 mijenja unique OPEN indeks na per-workday, što ne sužava timer query (`f3_1_workdays_workers/migration.sql:87-95`). `Moj dan` odvojeno vraća stari OPEN dan (`workday-my-day.ts:83-101`).

Ugovor komentariše ±5-min provjeru (`packages/contracts/src/schemas.ts:2795-2805`); `applyTimer()` koristi klijentski `at` za datum i segment bez poređenja sa server `now` (`workday-timer-service.ts:367-386,455-517`). R4 sync zasebno poredi `deviceSentAt` i server time (`r4-sync-service.ts:281-293`).

`localId` se traži među `work_entries.id` nakon `ensureDay()` i poredi samo ID (`workday-timer-service.ts:385-396`). Start koristi ID segmenta, pause kreira drugi ID, a finish ne upisuje event ID (`:464-527`); provjera nije action/payload hash ni potpuni receipt.

## M03-F005 — assignment warning read/write

`assignmentsForWorker()` izračuna boolean „ima li bilo koju dodjelu danas“ (`workday-timer-service.ts:281-317`). Uz eksplicitni `projectId`, timer provjerava da projekat postoji/aktivan, ali warning se postavlja samo kada radnik nema nijednu današnju dodjelu (`:417-489`). R4 sync provjerava izabrani projekat po datumu i zapisuje `review_flags` (`r4-sync-service.ts:281-320,815-843`).

`WorkdayReviewRow`/sedmični read ne vraćaju ni `assignment_warning` ni segment `review_flags` (`workday-review.ts:13-28,66-90`; `workday-timer-service.ts:778-798,837-878`). Warning u timer odgovoru zato nije dokaz da ga uredski pregled može vidjeti (`workday-timer-service.ts:164-175,263-275`).

## M03-F006 — week projection i decision evidence

F3 migracija dodaje nullable `work_week_approvals.reviewed_snapshot` (`f3_1_workdays_workers/migration.sql:140-147`). `decideWeek()` ne čita/upisuje polje; APPROVE provjerava barem jedan confirmed dan, REJECT nema disposition/readiness gate, a postojeći jedinstveni sedmični red se prepisuje (`workday-week-actions.ts:50-100`). `lockWeek()` postavlja sedmicu LOCKED i ažurira samo FOREMAN_CONFIRMED dane, pa SUBMITTED može ostati (`:104-155`).

`weekView()` čita policy, roster, zaglavlja, entry i conflict projekcije u više upita (`workday-timer-service.ts:818-947`); nema digest/snapshot tokena, a `withCompany` ne postavlja isolation level (`packages/db/src/tenant.ts:77-81`). `header_version` i `work_entries.version` ne rastu kroz sve timer/approval write putanje (`workday-timer-service.ts:458-517,648-652,1006-1010`; `workday-approval.ts:134-137`). `reviewState` zavisi od sata/praga (`workday-timer-service.ts:887-910`).

Roster u PROJECTS opsegu se izvodi iz dodjele važeće danas prije historijskih dana (`workday-timer-service.ts:822-861`). Roster/worker writers postoje u `project-service.ts:674-691,832-915,1254-1269`, `tender-convert.ts:290`, `worker-service.ts:256-284,1118-1151` i `import-service.ts:664-705`; u pregledu nije nađen zajednički week lock s njima.

## M03-F007/015 — agregacija WORK/BREAK i granice vremena

`sumSegmentMinutes()` zbraja interval bez `kind` i bez rezanja po ponoći/sedmici (`packages/domain/src/workdays.ts:96-140`). `loadDayBy()` i `weekView()` mapiraju sve segmente, uključujući BREAK (`workday-timer-service.ts:204-253,864-897`); week grupiše interval po workdayu. CSV koristi minute iz week view-a (`ured/radni-dani/sedmica/week-csv.ts:15-33`). Cost writer, nasuprot tome, filtrira `kind='WORK'` (`cost-entry-service.ts:345-383`).

## M03-F008 — overlap i dugačak segment

DB overlap guard postoji; domenski `overlapMessage()` nema nađen production caller (`packages/domain/src/workdays.ts:239-254`). Timer insert greška ide u generički route handler (`api/workdays/timer/route.ts:16-30`; `server/api.ts:38-54`). U pregledanim M3 timer putanjama nije nađena provjera rada dužeg od 16 h bez pauze.

## M03-F009/010 — conflict identity i provenance

F3 dodaje `entity_type/entity_id` i ostavlja historijske NULL (`f3_1_workdays_workers/migration.sql:97-138`). Zajednički `createConflict()` upisuje stara polja, uključujući `work_entry_id`, ne nova entity polja (`r4-sync-service.ts:424-467`). Resolver/UI su work-entry/vrijeme-orijentisani (`workday-resolve.ts:257-399`; `ured/sukobi/[id]/conflict-detail-client.tsx:67-203`).

Migracija uvodi `segment_source` i `tz_offset_minutes` (`f3_1_workdays_workers/migration.sql:69-85`); timer ih zadaje, ali R4 entry insert/update i accepted resolver ne navode (`r4-sync-service.ts:833-859`; `workday-resolve.ts:348-358`). Payload nema zaseban offset property (`packages/domain/src/r4-sync.ts:131-141`).

## M03-F011 — receipts i purge

`sync_receipts.result_expires_at` ima 90-day default; DB trigger čuva key/hash i dozvoljava rezultat da postane NULL po isteku (`r4_workday_core/migration.sql:171-236`). `saveReceipt()` ne postavlja firmni rok (`r4-sync-service.ts`); bootstrap daje SELECT/INSERT, bez direktnog UPDATE (`bootstrap/grants.sql:101`; `privilege-matrix.tsv:91`).

`sync.purge` čisti resolved `sync_conflicts.received_payload`, ne receipt result (`apps/worker/src/sync-purge.ts:41-83`). Worker kompanije dolaze iz active-only helpera (`apps/worker/src/company-ids.ts:1`; `f11_worker_company_ids/migration.sql`), a nije nađen writer koji čisti receipt result.

## M03-F013 — day kind i ledger

`setDayKind()` odbija LOCKED day/OPEN segments, ali ne provjerava completed WORK segments ili cost source prije update-a (`workday-timer-service.ts:692-760`). `bookWorkdayCost()` bira WORK/KNOWN_END segmente bez `day_kind` filtera (`cost-entry-service.ts:350-385`). `reviseWorkday()` čuva generički JSONB payload, ne state machine (`workday-week-actions.ts:190`).

F6/Sweep2 M6 triggers slušaju payroll-period/source promjene, ne M3 approval/week immutability niti project `cost_entries` storno (`f6_1_obracun/migration.sql:535-599`; `sweep2_locked_pay_corrections/migration.sql:5-64`). M3 timer/sync/UI putanjama nije nađen `company_holidays` lookup; odvojeni CRUD postoji (`company-service.ts`).

## M03-F014 — week start i default datum

`weekBounds()` prihvata validan ISO date kao početak i gradi 7 dana; API GET/decide/lock provjeravaju format, ne ponedjeljak (`workday-timer-service.ts:771-816`; `api/workdays/week/route.ts:15-25`; `api/work-weeks/decide/route.ts:15-35`; `api/work-weeks/lock/route.ts:15-24`). Stranica podrazumijeva datum preko UTC `toISOString()` (`ured/radni-dani/sedmica/page.tsx:39-45`).

## Granice dokaza

Brojevi linija su iz čitanja aktivne grane na datumu snimka. Migracija, grant, test fajl ili worker raspored ne dokazuju primjenu na bazi ili isporuku u produkciji. Nisu pokrenuti testovi, typecheck, build, audit lint-all, preflight, DB/RLS probe, deploy ni pilot.
