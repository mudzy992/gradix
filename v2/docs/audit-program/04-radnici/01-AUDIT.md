# M04 — Radnici: statički audit

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Kodna osnova:** `e7a37910a9c0a651d3d77a059592d755330b399c`.

**Normativno:** [specifikacija 04](../../specs/04-radnici.md), [specifikacija 02](../../specs/02-obaveze-s-rokom.md). Specifikacije i poslovni kod nisu mijenjani. Posebna M4 vlasnička odluka nije zabilježena.

## Opseg i dokazni standard

Pregledani su M4 web/API/UI, worker/oprema servisi, shared import/obligation tokovi, relevantna domena, migracije/grants/RLS, attachment purge i testni ankeri. Mobile nije pregledan. Test fajlovi/migracije su samo pročitani; nijedan test, typecheck, build, DB/preflight, deploy ili pilot nije pokrenut. Njihovo prisustvo ne dokazuje prolaz, primjenu na ciljnoj bazi ili runtime ponašanje.

Svi nalazi su statički kandidati; težina je **privremena**. Detaljniji tragovi su u [01-AUDIT-DODATAK.md](01-AUDIT-DODATAK.md). Nakon vlasničke trijaže odluke se zapisuju u `../ODLUKE.md`.

## Sažetak

Prisutan je web/API CRUD radnika, profil, osjetljivi ACCESS audit, satnice, dopust, zaduženja, bulk, offboarding, uvoz, obaveze, PPE template API i attachment purge. Statički kandidati se odnose na scope liste, PATCH semantiku, punu `worker_history`, bulk atomarnost, offboarding/membership/assignment/retention, fotografiju, odgovorne osobe/import reference, OZO i vozačke kategorije.

## Privremeni nalazi

M04-F001 | S1 privremena | Worker lista dobija tenant, ali ne actor/session scope koji koristi profilni tok. | Dokaz: `v2/apps/web/src/app/api/workers/route.ts:15-20`; `v2/apps/web/src/server/equipment-service.ts:148-185`; `v2/apps/web/src/server/worker-service.ts:30-40,153`. | Prijedlog: potvrditi M4 scope i primijeniti isti server-side predicate na list/detail.

M04-F002 | S2 privremena | Workers PATCH schema je partial, ali validator i update tretiraju zahtjev kao replacement i mogu null-ovati izostavljena polja. | Dokaz: `v2/apps/web/src/app/api/workers/[id]/route.ts:11-26`; `v2/apps/web/src/server/equipment-service.ts:103-145,241-298`. | Prijedlog: ugovoriti merge semantiku i testirati sparse/null/invalid input.

M04-F003 | S2 privremena | `worker_history` nije upisana kroz sve specom obuhvaćene single, bulk, active i rate writers. | Dokaz: `v2/apps/web/src/server/worker-service.ts:224-318,409-550,1244-1317`; `v2/apps/web/src/server/equipment-service.ts:241-326`; `v2/packages/db/bootstrap/grants.sql:84-89`. | Prijedlog: popuniti staru/novu vrijednost i audit u istoj transakciji za svaki writer.

M04-F004 | S1 privremena | Bulk service/test očekuju djelimičan uspjeh, suprotno zaključanoj specifikaciji „jedna greška = 0 izmjena“. | Dokaz: `v2/apps/web/src/server/worker-service.ts:1195-1317`; `v2/apps/web/src/server/phase3.integration.test.ts:588-602`. | Prijedlog: prvo razriješiti policy konflikt, zatim validirati sve targete prije commit-a.

M04-F005 | S1 privremena | Offboarding void-a aktivne assignment-e koje DB guard odbija kada postoje workday-i u periodu. | Dokaz: `v2/apps/web/src/server/worker-service.ts:1116-1123`; `v2/packages/db/migrations/20261110130000_r3_assignment_history_guard/migration.sql:118-137`. | Prijedlog: definisati završetak buduće dostupnosti bez brisanja historije ili zaobilaženja guarda.

M04-F006 | S1 privremena | Offboard `keepUserAccount` grana preskače i session revoke; pregledana putanja ne zatvara company membership. | Dokaz: `v2/apps/web/src/server/worker-service.ts:1125-1139`; `v2/packages/contracts/src/schemas.ts:3095-3109`; `v2/apps/web/src/server/tenant-context.ts:135-148`. | Prijedlog: razdvojiti globalni user nalog, firmni membership i firmne sesije.

M04-F007 | S1 privremena | Sensitive attachment purge traži `ended_at`, bez deaktivacije fallbacka; nakon object delete označava red `deleted`. | Dokaz: `v2/apps/worker/src/attachments-purge.ts:68-83,117-143`; `v2/apps/web/src/server/equipment-service.ts:301-326`; `v2/packages/db/bootstrap/grants.sql:89`. | Prijedlog: potvrditi clock start i row/tombstone lifecycle uz minimalni tenant-safe ACL.

M04-F008 | S2 privremena | Worker profile prima raw `photoObjectKey`, ali pregledani photo upload/worker attachment ownership tok nije pronađen. | Dokaz: `v2/packages/contracts/src/schemas.ts:2941-2958`; `v2/apps/web/src/server/worker-service.ts:51-65,267-305`; `v2/packages/domain/src/attachments.ts:22-30`; `v2/apps/web/src/server/attachment-access.ts:28-58`. | Prijedlog: povezati foto s autorizovanim attachment upload/read lifecycle-om.

M04-F009 | S1 privremena | Worker obligation create/missing/import putanje ne izvode odgovornog iz radnikovog supervisor user naloga. | Dokaz: `v2/apps/web/src/server/obligation-service.ts:757-785`; `v2/apps/web/src/server/obligation-requirement-service.ts:553-567`; `v2/apps/web/src/server/obligation-import-service.ts:450-507`. | Prijedlog: odobriti supervisor→user fallback i eksplicitno riješiti neaktivan/nedostajući nalog.

M04-F010 | S2 privremena | Worker import supervisor indeks sadrži ranije postojeće radnike; parent dodat u istom fajlu može ostati NULL. | Dokaz: `v2/apps/web/src/server/import-service.ts:625-681`; `v2/apps/web/src/server/import.integration.test.ts:39-52`. | Prijedlog: razriješiti reference u previewu prije apply-a i prijaviti ambiguous/unmatched.

M04-F011 | S2 privremena | PPE template postoji na API/service strani, ali izdavanje UI ne bira template; `sizeRequired` ne odbija NULL. | Dokaz: `v2/apps/web/src/server/worker-service.ts:767-823,955-1030`; `v2/apps/web/src/app/ured/radnici/[id]/worker-dialogs.tsx:90-119`; `v2/packages/contracts/src/schemas.ts:3043-3055`. | Prijedlog: uskladiti UI/contract/DB validaciju po stavci.

M04-F012 | S2 privremena | `drive_vehicle`/haul tok ne učitava worker `driving_categories` kao warning signal. | Dokaz: `v2/packages/domain/src/can-use-entity.ts:29-45,54-72,131-145`; `v2/apps/web/src/server/usage-service.ts:49-113`; `v2/apps/web/src/server/haul-service.ts:103-128`. | Prijedlog: spojiti M4 category warning s M5 usage consumerom bez dupliranja M2 expiry blokade.

## Kontrole i vlasnička pitanja

- Pregledani kod ima tenant filtere, osjetljivi profil vraća `null` bez prava i ACCESS-auditira; stope čuvaju historijske redove; offboarding i DB worker history/issuance grantovi su prisutni. To ne dokazuje efektivni ACL/RLS ni ciljnu DB primjenu.
- Otvoreno za vlasnika: worker-list role/scope; bulk all-or-nothing naspram postojećeg testa; assignment guard pri offboardu; membership/session semantika; retencijski fallback i attachment tombstone; supervisor fallback; PPE UI/size; driver warning.
- Nema promjene poslovnog koda, specifikacija, mobile-a, baze ili migracija. Implementacija ostaje iza **`KREĆEMO U KODIRANJE: 4`**.
