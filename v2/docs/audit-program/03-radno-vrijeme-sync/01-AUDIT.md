# M03 — Radno vrijeme, terenski unos i sync: statički audit

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**Normativno:** [zaključana specifikacija 03](../../specs/03-radno-vrijeme-sync.md). **Vlasničke odluke:** `../ODLUKE.md`, D-023–D-039. Ovaj audit je statički; specifikacija i poslovni kod nisu mijenjani.

## Opseg i mjerilo

Pregledan je web/API M3 tok, dijelovi `v2/packages/*` koje koristi, M3 migracije, relevantni worker i postojeći testni ankeri. Mobile nije pregledan. Testovi su samo pročitani kao fajlovi; nisu pokrenuti. Nisu izvršeni typecheck, build, preflight, DB/RLS probe, deploy ni pilot. Prisustvo migracije ili testa ne dokazuje primjenu ili prolaz.

Nalazi su privremeni i zasnovani na pregledu koda prema zaključanoj specifikaciji, `INVARIJANTE.md` i zapisanim odlukama. Težina svakog nalaza je **privremena**; nema runtime potvrde.

## Sažetak

Osnovni web tokovi postoje: timer i workday zapisi, sedmični read model, single/bulk potvrda, odluke sedmice, R4 sync i receipts, conflict resolver te `sync.purge`. RLS/tenant kontrole i testni ankeri su prisutni u repozitoriju. To nisu dokazi živog ponašanja.

Statički kandidati grupišu se oko scopea, readiness/self gateova, timer datuma/retry, statusnog snapshot-a sedmice, WORK/BREAK obračuna, entity conflict provenance i receipt retention. Detaljni dokazni tragovi su u [01-AUDIT-DODATAK.md](01-AUDIT-DODATAK.md); raspored politika ostaje u D-023–D-039.

## Privremeni nalazi

`M03-F001 | S0 privremena | Sedmični read/decision putanje ne primjenjuju isti role∩scope predikat kao M3 review. | Dokaz: v2/apps/web/src/server/workday-review.ts:39-51; v2/apps/web/src/server/workday-timer-service.ts:806-861; v2/apps/web/src/server/workday-week-actions.ts:20-155. | Prijedlog: centralizovati server-side scope i testirati sve session scope oblike.`

`M03-F002 | S1 privremena | Single i bulk confirm imaju različite self, day/week, conflict/segment i scope preflight provjere; bulk može potvrditi default DRAFT dan. | Dokaz: v2/apps/web/src/server/workday-approval.ts:90-157; v2/apps/web/src/server/workday-timer-service.ts:959-1040. | Prijedlog: ujednačiti readiness i atomsku statusnu promjenu prije knjiženja.`

`M03-F003 | S1 privremena | Timer traži OPEN segment po radniku, ne po datumu; pause/finish mogu zatvoriti stari dan kroz današnji zahtjev. | Dokaz: v2/apps/web/src/server/workday-timer-service.ts:400-415,490-533; v2/packages/db/migrations/20261124140000_f3_1_workdays_workers/migration.sql:87-95. | Prijedlog: akcije ciljaju kanonski dan/segment i verzioniraju izmijenjeni zapis.`

`M03-F004 | S1 privremena | Live timer koristi klijentski at za datum i vrijeme bez komentarisane ±5 min provjere. | Dokaz: v2/packages/contracts/src/schemas.ts:2795-2805; v2/apps/web/src/server/workday-timer-service.ts:367-386,455-517. | Prijedlog: odvojiti live, offline i ručni clock-source prije upisa.`

`M03-F005 | S1 privremena | Timer assignment warning je vezan za bilo koju dodjelu radnika, a sync flag nije uključen u uredski read model. | Dokaz: v2/apps/web/src/server/workday-timer-service.ts:281-317,417-489; v2/apps/web/src/server/workday-review.ts:13-28,66-90. | Prijedlog: izvesti warning iz izabranog projekta/datuma i vratiti ga u review projection.`

`M03-F006 | S1 privremena | Sedmična odluka ne koristi reviewed_snapshot, ne čuva decision history, a lock putanja može ostaviti SUBMITTED dan. | Dokaz: v2/packages/db/migrations/20261124140000_f3_1_workdays_workers/migration.sql:140-147; v2/apps/web/src/server/workday-week-actions.ts:50-155. | Prijedlog: specifikovati snapshot/freshness, disposition i append-only history prije write-a.`

`M03-F007 | S1 privremena | Read-model minute ne sijeku interval po ponoći/sedmici prije pripisivanja datumu workdaya. | Dokaz: v2/packages/domain/src/workdays.ts:113-140; v2/apps/web/src/server/workday-timer-service.ts:837-912. | Prijedlog: jedan business-time-zone split helper za dnevni i sedmični prikaz.`

`M03-F008 | S1 privremena | DB overlap guard postoji, ali timer putanja nema nađen ljudski prevod; insert greška postaje generički INTERNAL. | Dokaz: v2/packages/domain/src/workdays.ts:239-254; v2/apps/web/src/app/api/workdays/timer/route.ts:16-30; v2/apps/web/src/server/api.ts:38-54. | Prijedlog: mapirati overlap u stabilan tipizirani odgovor i testirati race.`

`M03-F009 | S1 privremena | Novi sync conflict writer ne popunjava F3 entity_type/entity_id, a resolver/UI su time/work-entry orijentisani. | Dokaz: v2/packages/db/migrations/20261124140000_f3_1_workdays_workers/migration.sql:97-138; v2/apps/web/src/server/r4-sync-service.ts:424-467; v2/apps/web/src/server/workday-resolve.ts:257-399. | Prijedlog: M3 i vlasnici drugih entiteta dogovaraju tipizirani resolver boundary.`

`M03-F010 | S2 privremena | R4 sync upis ne navodi segment_source ni tz_offset_minutes, pa DB default može pogrešno označiti provenance. | Dokaz: v2/packages/db/migrations/20261124140000_f3_1_workdays_workers/migration.sql:69-85; v2/apps/web/src/server/r4-sync-service.ts:833-859. | Prijedlog: čuvati odobreni source/offset kroz push i resolution.`

`M03-F011 | S2 privremena | sync.purge čisti conflict payload, ne receipt result; receipt rok je fiksni i worker koristi active-only firme. | Dokaz: v2/apps/worker/src/sync-purge.ts:41-83; v2/packages/db/migrations/20261110150000_r4_workday_core/migration.sql:171-236; v2/apps/worker/src/company-ids.ts:1-20. | Prijedlog: definisati tenant-safe per-company receipt purge i ACL.`

`M03-F012 | S1 privremena | localId dedupe poredi samo work_entries.id; pause/finish nemaju trajni event receipt za identičan retry. | Dokaz: v2/apps/web/src/server/workday-timer-service.ts:385-396,464-527. | Prijedlog: idempotency ključ veže action/payload/datum i čuva ishod.`

`M03-F013 | S1 privremena | setDayKind može mijenjati dan nakon završenog WORK-a, dok cost writer ne filtrira day_kind niti veže correction ledger. | Dokaz: v2/apps/web/src/server/workday-timer-service.ts:692-760; v2/apps/web/src/server/cost-entry-service.ts:350-385. | Prijedlog: tipizirati revision/correction i project-ledger reconciliation.`

`M03-F014 | S2 privremena | Historijski PROJECTS roster koristi današnje assignment-e; API sedmični ključ prihvata datum koji nije ponedjeljak. | Dokaz: v2/apps/web/src/server/workday-timer-service.ts:771-861; v2/apps/web/src/app/api/workdays/week/route.ts:15-25. | Prijedlog: koristiti assignment history i normalizovati week key server-side.`

`M03-F015 | S1 privremena | Dnevni/sedmični sum helper zbraja BREAK kao radne minute, iako cost writer bira WORK. | Dokaz: v2/apps/web/src/server/workday-timer-service.ts:204-253,864-897; v2/packages/domain/src/workdays.ts:96-140; v2/apps/web/src/server/cost-entry-service.ts:345-383. | Prijedlog: filterisati WORK prije agregacije i uskladiti CSV/read model.`

## Kontrole i granice

- Pregledane R4/R4b migracije sadrže tenant RLS, workday/entry identitet i overlap zaštite; to ne dokazuje efektivnu ACL/RLS konfiguraciju ciljne baze.
- Postoje testni ankeri za timer, scope, approval, sync, resolver, UI, DB i worker. Njihovi tačni naslovi i putanje su u matrici; nijedan nije izvršen.
- M6 payroll correction triggeri nisu dokaz M3 source immutability ili project `cost_entries` storno; M5/M10 typed conflict rad ostaje na vlasničkom boundaryju. Neslaganje M6/M7/paid-break vlasništva je evidentirano u `00-VEZE.md`.
- Nema izmjene poslovnog koda, locked spec-a, mobile-a, DB-a, migracija, deploy-a ili pilota.
