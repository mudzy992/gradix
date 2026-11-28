# Modul 4 — Radnici: plan nakon trijaže

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 04](../../specs/04-radnici.md), [specifikacija 02](../../specs/02-obaveze-s-rokom.md).

**Status:** fazni prijedlog; nijedna stavka nije odobrena za implementaciju ili započeta. M4 kandidati/težine čekaju vlasničku trijažu. Zaključane specifikacije i poslovni kod ostaju netaknuti do **`KREĆEMO U KODIRANJE: 4`**.

## 1. Kapije prije koda

1. Vlasnik potvrđuje dispoziciju/težinu M4-01–M4-12 i efektivni opseg liste radnika za PM/šefa, uključujući active-vs-historical assignment.
2. Razriješiti offboarding uz DB assignment-workday guard; membership/session ponašanje kad se zadržava globalni nalog; značenje `setWorkerActive`; i retencijski datum/tombstone naspram fizičkog brisanja attachment reda.
3. Definisati fallback odgovorne osobe kad supervisor nema aktivni nalog i pravilo za nerazriješen/ambiguous supervisor pri worker importu.
4. Potvrditi OZO šablon UI i veličine po stavci; za novi obrazac ili ekran pribaviti `UI-ODOBRENJE`. Potvrditi M4↔M5 interfejs za `drive_vehicle` warning i M4↔M2 odgovornog/retenciju.
5. Sačuvati zaključane specifikacije 02/04. Svaka tražena promjena pravila vraća se vlasniku prije dizajna/koda. Nema DB probe/preflight/deploy dok nije zasebno naručeno.

## 2. Predloženi redoslijed

### Korak A — Vidljivost i API ugovori (M4-01/02)

**Površine:** `/api/workers`, `equipment-service.ts#listWorkers/updateWorker`, `worker-service.ts#workerVisible`, `permissions.ts`, `WorkerInput`, radnička lista/forma.

**Cilj:** actor context dođe do liste i svi worker read/write endpoints imaju jedan odobren role∩session-scope predicate. Dogovoriti active/historical assignment semantiku. Razdvojiti pravi sparse PATCH od full-form ugovora; izostavljeno polje ostaje nepromijenjeno.

**Gate:** role/scope test matrix za listu i detail, projekat/SELF/cross-company; sparse patch, explicit-null, required merge i invalid input bez djelimične izmjene. Ne zaključivati M4 policy samo iz M3 nalaza.

### Korak B — Historija i atomarnost bulk operacija (M4-03/04)

**Površine:** `equipment-service.ts#updateWorker/setWorkerActive`, `worker-service.ts#patchWorkerProfile/addRate/closeRate/bulkWorkers/offboardWorker`, `worker_history`, `audit_events`, bulk route/contracts.

**Cilj:** implementacijski prijedlog iz dizajna: history + audit za sva polja iz speca; validacija svih targeta prije write-a; sve-ili-ništa za ekipu, nadređenog i grupnu stopu.

**Gate:** fault injection ili DB constraint za svaku bulk akciju daje nula DB promjena; success piše tačne N history redove i batch audit u istoj transakciji; single i bulk mijenjaju iste propisane history fields; sensitive values se ne izlažu kroz history API bez prava. Spec 04 ostaje mjerodavna ako postojeći test očekuje djelimičan uspjeh.

### Korak C — Offboarding, assignment i account granice (M4-05/06)

**Površine:** `worker-service.ts#offboardWorker`, `/api/workers/:id/offboard`, `WorkerOffboardInput`, `/api/workers/:id/active`, `r3_assignment_history_guard`, company membership/session/auth tokovi.

**Cilj:** sačuvati historijski workday i assignment; prekinuti buduću radnu raspoloživost kroz odobren assignment lifecycle; povrat/otpis, membership, sesije, obaveze, worker status, history/audit su atomski. Globalni nalog i firma-membership su odvojene odluke.

**Gate:** postojeći pozitivan test ostaje; dodatni assignment sa stvarnim workday-om u njegovom periodu mora uspješno proći odobrenu zatvarajuću semantiku ili dati stabilnu typed grešku bez djelimičnog offboarda. Više firmi: odlazak gasi samo membership/sesije firme koja se napušta; `keepUserAccount` true/false i `setWorkerActive` ne zaobilaze pravilo. Testirati opremu, otpis reason, rollback, ponovni zahtjev, duty/deadline i reaktivaciju. Ne uklanjati/zaobilaziti DB guard.

### Korak D — Retencija i fotografija (M4-07/08)

**Površine:** `attachments-purge.ts`, worker `attachments.purge`, `attachments` DDL/grants, attachment service/access, worker profile schema/service, spec 02 retencija.

**Cilj:** izabrani datum početka osjetljive retencije (`ended_at` ili deactivate fallback) i potvrđen row/tombstone lifecycle; minimalno privilegovan purge uz audit bez sadržaja. Fotografija dobija ownership kroz attachment servis, validaciju i worker permissions, ne raw `photoObjectKey` update.

**Gate:** pre/post 24 mjeseca i fallback slučajevi; objekat nedostupan → status ostaje pokušljiv; retry idempotentan; nakon uspjeha nema dostupnog sadržaja, audit bez sadržaja, DB metadata odgovara odluci. Foto: 5 MB, image bytes, tenant/worker IDOR, zamjena i pristup. Za bilo koju schema/grant promjenu traži se DB preflight i effective ACL test nakon kodne kapije.

### Korak E — Nadređeni, obaveze i import (M4-09/10)

**Površine:** `obligation-service.ts#createObligation`, `obligation-requirement-service.ts#createMissingObligations`, `obligation-import-service.ts#applyImport`, `import-service.ts#loadSupervisorIndex/insertWorkerRow`, rute/forme za odgovornu osobu.

**Cilj:** jedan supervisor→user membership resolver za worker obligation tokove; explicit responsible uvijek pobjeđuje; bez sigurnog supervisor fallbacka čeka se vlasnička odluka. Import preview razrješava reference postojećih i novih radnika bez tihog `NULL`.

**Gate:** direct/missing/import/replace putanje, supervisor linked/unlinked/inactive/no membership, same-file parent, ambiguous/unmatched names, duplicate import; preview bez upisa i bez automatskog spajanja osoba.

### Korak F — OZO workflow i category warning (M4-11/12)

**Površine:** PPE template API/service/DDL, worker detail dialogs, OZO settings page, `WorkerIssuanceInput`, `can-use-entity.ts`, `usage-service.ts`, `haul-service.ts` i M5 interface.

**Cilj:** šablon se kreira/uređuje/izdaje u webu uz jednu atomarnu stavku po red; `sizeRequired` pokriven po stavci; M4 driving category vraća warning-only `CATEGORY` signal u turi. M2 expiry remains separate blocking obligation.

**Gate:** UI i contract tok za individual/template XOR; required sizes, više veličina, invalid template/quantity, all-or-nothing issue and returns; driver matching/mismatching categories; missing/expired license separate from category. Novi UI obrazac čeka `UI-ODOBRENJE`.

### Korak G — Provjera i dokaz

Tek poslije zasebne kodne fraze: pokrenuti ciljane unit/server integration/UI tests, DB RLS/grant/preflight, race/rollback probe, typecheck/lint/build. Prikazati komande, datum i stvarni rezultat. Testni fajl, migracija ili CI status sami ne dokazuju deploy ni živu bazu. Deploy/pilot/owner review ostaju zasebne kapije.

## 3. Testni ankeri i zavisnosti

- Server: `phase3.integration.test.ts` (osjetljivi profil, stope, dopust, issuances, offboard, bulk); `scope-roles.integration.test.ts`; `equipment-isolation.integration.test.ts`; `import.integration.test.ts`.
- UI: `workers-client.test.tsx`, `worker-detail-client.test.tsx`.
- Worker/DB: `company-ids.integration.test.ts` (retencija starih pending priloga); F3 migration/bootstrap grants/preflight matrix.
- Zavisnosti: M1 (membership/sesije/ACCESS), M2 (obaveze, odgovorni, attachment retention), M3 (assignment history/workdays), M5 (haul warning consumer), M6 (rate-at-work-date). Mobilni kod/UI/test nije uključen.
- Navedeni ankeri nisu pokrenuti u ovom auditu. Nema dokaza o ciljnom DB stanju, test prolazu, deployu ili pilotu.

**Trenutna faza ostaje statički audit.** Ni jedan korak iz ovog plana nije započet u poslovnom kodu.
