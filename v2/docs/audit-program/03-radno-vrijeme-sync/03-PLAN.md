# M03 — Radno vrijeme, terenski unos i sync: plan

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [specifikacija 03](../../specs/03-radno-vrijeme-sync.md).

**Status:** audit-only plan; nijedan package nije započet u business kodu. Owner policy IDs su u `../ODLUKE.md` D-023–D-039. Kodiranje zahtijeva izričitu frazu **`KREĆEMO U KODIRANJE: 3`**.

## 1. Kapije

1. Potvrditi nalaze/težine i zatvoriti otvorene tehničke odluke iz `02-DIZAJN.md`; ne mijenjati locked spec bez nove odluke.
2. Napraviti DB/schema/grant/RLS plan prije novih tabela, kolona ili SECURITY DEFINER entrypoint-a. Dodirnuti `privilege-matrix.tsv` i generated schema zajedno s migracijom.
3. M5/M10 potvrđuju typed entity resolver interfejse; M6/M7 razriješe payroll/paid-break ownership granice iz `00-VEZE.md`.
4. Do kodne fraze ne mijenjati app, shared contract, migracije, worker, mobile ni produkcijsku bazu.

## 2. Paketi rada i redoslijed

### P1 — Efektivni scope i read projection

**Površine:** `permissions.ts`, `workday-review.ts`, `workday-timer-service.ts`, `workday-week-actions.ts`, week/conflict API i postojeće uredske stranice.

**Ishod:** jedan testabilan server scope resolver; tenant, role, membership scope i assignment history se provjeravaju na svakom read/write ulazu. Week roster se izvodi iz historijskih datuma; API week key se normalizuje/validira.

**Gate:** matrizirati sve role i `COMPANY`/`PROJECTS` session oblike, self/other-company/neprijavljen; read, kind, bulk, decision, lock i conflict detail/resolve ne smiju širiti dozvolu. Policy reference: D-023, D-038.

### P2 — Timer lifecycle, input i idempotency

**Površine:** timer service/route, `WorkdayTimerInput`, day/entry version fields i DB constraints.

**Ishod:** server-side datum/clock validation, action-targeted segment lookup, persistent action+payload idempotency receipt i tipizirani overlap response. Ako storage traži migraciju, dodati tenant uniqueness/RLS/grants/preflight prije deploy-a.

**Gate:** stari OPEN + novi datum; sve četiri action retry; isti key uz promijenjeni action/payload/date; ±5/live/offline/manual clock; invalid date prije DB cast-a; paralelni start/overlap i header/entry version na pravom zapisu. Policy refs: D-027, D-035.

### P3 — Confirm/bulk parity i sync submission gate

**Površine:** `workday-approval.ts`, `bulkConfirm`, workday/sync route/service, `sync-workday-scope.ts`, cost writer i audit.

**Ishod:** shared readiness predicate, actor self guard, day/week/conflict/segment state check, concurrency protocol i atomic confirm+cost. Sync gates se primjenjuju na oba M3 payload tipa, bez sync approval/cost side effecta.

**Gate:** single/bulk parity; default DRAFT; self/other worker; work_entry/workday conflict; OPEN segment; scope mismatch; week transitions; rejected write nema djelimičnog status/cost/audit; paralelni confirm, timer, sync, conflict resolve, week decision/lock. Policy refs: D-024–D-026.

### P4 — Week projection, snapshot i decision history

**Površine:** `weekView`, `WeekDecideInput`, `work_week_approvals`, migrations, decision API/UI, CSV.

**Ishod:** server-owned canonical projection/digest, explicit source/disposition schema, consistent read snapshot, shared serialization lock sa svim projection writer-ima, append-only decision evidence. `reviewed_snapshot` use/schema se odlučuje prije migracije.

**Gate:** prazan worker-date slot; stale digest; `asOf` threshold; concurrent day/entry/conflict/assignment writes; REJECT/re-review/APPROVE historija; lock sa submitted; grid/CSV i decision s istim projection-om. Policy refs: D-029–D-030.

### P5 — Minute totals, day kind i correction ledger

**Površine:** `packages/domain/src/workdays.ts`, day/week read models, CSV, `setDayKind`/revision, cost ledger i holiday lookup.

**Ishod:** jedan WORK-only split-then-round helper; tipizirani audited correction i odvojeni project ledger reversal/replacement; tenant-scoped holiday suggestion po business date. M6 payroll correction ostaje zaseban write path.

**Gate:** WORK/BREAK; ponoć/week boundary u firmnoj zoni; tri rounding moda; pre/post-confirm; project cost pending/posted/reversed; locked original; M3 day/week × M6 pay-period status; holiday/non-working/working dates. Policy refs: D-031, D-036–D-039.

### P6 — Typed sync conflicts, provenance i receipt retention

**Površine:** shared `createConflict`, R4 entity handlers, resolver/UI, `work_entries`, `sync_receipts`, `sync-purge`, grants/worker lookup.

**Ishod:** typed key/resolver za M3 entitete, source/offset roundtrip, per-company expiry/backfill, permanent replay key/hash i bounded tenant-safe receipt purge. M5/M10 daju svoje entity scope/handler ugovore prije rollout-a.

**Gate:** workday/work_entry plus M5/M10 handoff; unsupported entity ne može biti time-edited; tenant isolation; inactive company; legacy expiry non-shortening; expiry/idempotent retry; `SKIP LOCKED`; direct receipt DML denied. Policy refs: D-032–D-034.

### P7 — End-to-end acceptance i release evidence

Pokrenuti odobrene unit/integration/UI, typecheck, lint, build, migracijski preflight, ACL/RLS i concurrency testove tek nakon implementacije. Bilježiti tačne komande i rezultate. Deployment, mobile kompatibilnost i pilot su odvojeni gateovi; CI ili postojeći test fajl ih ne dokazuje.

## 3. Zavisnosti i rizici

- P1 je preduvjet za confirm, week decision i conflict handlers; P2/P3/P4 dijele idempotency/version/lock semantiku.
- P4 freshness zavisi od potpunog writer inventory-ja i shared lock-a, uključujući roster/assignment promjene; lokalni locks nisu dovoljni sami po sebi.
- P5 utiče na M7 hours/payroll i M6 project cost; održati ownership separation iz `00-VEZE.md`.
- P6 mijenja shared R4 contract/DB/worker surface; ne proširivati M3 na M5/M10 resolver implementaciju bez njihovog owner sign-off-a.
- Receipt SECURITY DEFINER funkcija, all-company ID lookup i direct DML grants zahtijevaju posebno DB security review.
- Nema odobrenja za novu UI komponentu/pattern; koristiti postojeće web komponente ili zatražiti UI-odobrenje.

## 4. ODLOŽENO

Nema novih nalaza izvan M03-F001–M03-F015. Za tehnički dizajn ostaju: canonical projection/disposition enum; shared week lock/isolation i potpun writer set; timer receipt schema; correction record/ledger link; receipt purge ACL/backfill; holiday snapshot; M6/M7 ownership za paid break i `pay_corrections`. Sve vlasničke odluke ostaju referencirane po ID-u u `ODLUKE.md`, ne prepričavaju se ovdje.

**Stanje:** audit završen kao statički dokumentacioni prolaz; implementacija, testovi, DB probe, deploy i pilot nisu izvršeni.
