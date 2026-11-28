# M04 — Radnici: plan nakon trijaže

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 04](../../specs/04-radnici.md), [specifikacija 02](../../specs/02-obaveze-s-rokom.md).

**Status:** audit plan; nijedan paket nije započet u business code. M04-F001–F012/težine čekaju vlasničku trijažu. Spec/code ostaju netaknuti do **`KREĆEMO U KODIRANJE: 4`**.

## 1. Kapije

1. Vlasnik zatvara M4 role/scope, bulk semantics, offboard/assignment, membership/sessions, attachment retention, supervisor fallback, PPE and category warning questions.
2. Ako promjena M2/M3/M5/M6 ownership ili locked spec pravila treba, zaustaviti i tražiti owner odluku; ne zaključivati iz statičkog koda.
3. Prije novih columns/tables/entity types: migration + RLS/FORCE RLS + grants + generated schema + `privilege-matrix.tsv` + DB preflight/test plan.
4. Novi UI screen/pattern traži `UI-ODOBRENJE` prije build-a. Mobile nije scope.
5. Business code/migrations/worker/DB/deploy se ne mijenjaju prije `KREĆEMO U KODIRANJE: 4`.

## 2. Paketi rada

### P1 — Worker role/scope i CRUD contract (M04-F001/F002)

**Površine:** `/api/workers/**`, `equipment-service.ts#listWorkers/updateWorker`, `worker-service.ts#workerVisible`, `permissions.ts`, `WorkerInput`, list/profile UI.

**Ishod:** odobren M4 role×session scope i current-vs-historical assignment; server helper primijenjen kroz list/detail. PATCH je jasno partial merge ili replacement, bez implicit null/default.

**Gate:** svi M4 roles, other company/anonymous, COMPANY/PROJECTS/SELF; sparse, explicit-null, missing required, invalid merged value i concurrent patch; no data leak/partial write.

### P2 — Worker history i rates (M04-F003)

**Površine:** profile/base/active/bulk/rate/offboard writers, `worker_history`, `audit_events`, `worker_rates`, rate permission/UI.

**Ishod:** history coverage za svako field/write path iz speca; append-only old/new + actor/reason, audit atomicity, rate amount immutability.

**Gate:** single/bulk/active/rate/offboard writes upisuju očekivani history set; DB exception rollbacka source+history+audit; sensitive values redacted; overlapping validity odbija.

### P3 — All-or-nothing bulk (M04-F004)

**Površine:** `bulkWorkers()`, route, contract, validation, history/audit, list selection/UI.

**Ishod:** full target set validate-then-write u jednom transaction commit; ako jedan target/rate/supervisor invalid, 0 izmjena. Existing test očekuje partial behavior pa je policy gate obavezan prije promjene.

**Gate:** all three actions (team/supervisor/newRate), valid+invalid mixed batch, empty/duplicate target, overlap, concurrent retry; verify 0 rows/history/audit changes on any failure.

### P4 — Offboarding, assignment, membership (M04-F005/F006)

**Površine:** `offboardWorker`, `WorkerOffboardInput`, active endpoint, `project_assignments`, M3 history guard, `memberships`, `sessions`, auth context.

**Ishod:** approved end-date operation preserving M3 workday/assignment history; company membership and sessions close atomically; `keepUserAccount`/reactivation/active toggle semantics explicit.

**Gate:** assignment with workday within active interval, prior/later end date, issuance outstanding/write-off, multiple memberships, linked/unlinked user, keep true/false, retries and rollback; DB guard remains enabled.

### P5 — Sensitive attachment retention and worker photo (M04-F007/F008)

**Površine:** `attachments-purge`, worker job, M2 retention policy, attachment access/upload, worker profile schema/routes, ACL.

**Ishod:** approved retention clock fallback and tombstone/delete behavior; photo uses controlled attachment ownership, not raw object key update. Any SECURITY DEFINER or delete capability is narrowly scoped and tenant checked.

**Gate:** date boundaries/deactivation fallback; object delete failure/retry; no sensitive audit payload; photo actual bytes/MIME/5MB, worker/company IDOR, replace/read/purge; effective ACL/RLS preflight.

### P6 — Supervisor obligations and worker import (M04-F009/F010)

**Površine:** `obligation-service`, missing/import/replacement flows, `import-service#loadSupervisorIndex/insertWorkerRow`, preview UI.

**Ishod:** one supervisor→user+active membership resolver and owner-approved fallback; preview resolves existing and same-workbook parents before any apply.

**Gate:** explicit responsible precedence, supervisor has/no user, inactive/no membership, same-file parent, ambiguous/unmatched, blank, duplicate, direct/missing/import/replace; preview does not write and failed references are not silently nulled.

### P7 — PPE template and driving category seam (M04-F011/F012)

**Površine:** PPE templates API/service/DDL, worker dialogs, settings UI, `can-use-entity`, `usage-service`, `haul-service`, M5 contract.

**Ishod:** existing template API connected to approved UI; single-vs-template contract unambiguous; per-item sizeRequired; category warning signal wired to haul; M2 expiry remains separate.

**Gate:** multi-item atomic issue, required per-item sizes, invalid template/quantity, partial returns, tenant isolation, create/update/delete grants; category match/mismatch warning only, expired licence blocker separately tested.

### P8 — Verification and evidence

After implementation authorization, run targeted server/UI integration tests, DB migration/RLS/grants/preflight, typecheck, lint/build and rollback/race probes. Record exact command and outcome. Worker schedule/config, production deployment, real object storage, live notification and owner pilot are separate evidence; test-file presence alone is not proof.

## 3. Dependencies and risks

- M1: global account, membership, sessions and ACCESS audit. M2: obligations, responsible person and sensitive attachment retention. M3: assignment history/workday guard. M5: haul/category consumer. M6: rate at work date/payroll.
- Offboarding may touch workday-guarded assignment history and multi-company membership; no trigger/grant shortcut is acceptable.
- Attachment row deletion may conflict with no-DELETE app grants; solve through least-privilege tenant worker/DB path only after owner/DB security review.
- Import preview/apply is shared across worker/equipment/project data; do not make a broad import transaction change without identifying owner boundary.
- M4 existing tests include expected partial bulk behavior, while locked spec requires atomicity; do not silently update expected policy without owner disposition.
- No mobile work, new visual pattern, test run, DB mutation, deployment or pilot is included in this audit plan.

## 4. ODLOŽENO

Nema novih nalaza izvan M04-F001–M04-F012. Vlasnički odgovori su potrebni za M4 scope, partial-vs-replacement PATCH, bulk spec/test conflict, assignment end-date, account/membership/session semantics, retention fallback and tombstone, responsible fallback/import references, PPE screen/size/DELETE, and category warning ownership. Tehnički API/schema/race details slijede nakon tih odluka.

**Trenutna faza ostaje statički audit.** Nijedan paket nije implementiran.
