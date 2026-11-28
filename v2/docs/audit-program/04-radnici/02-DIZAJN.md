# M04 — Radnici: ciljni dizajn

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 04](../../specs/04-radnici.md), [specifikacija 02](../../specs/02-obaveze-s-rokom.md), [RULES](../RULES.md).

**Status:** prijedlog za vlasničku trijažu; nije odobren za kodiranje. Nema posebne M4 odluke u `ODLUKE.md`. Specifikacije i business code ostaju netaknuti do **`KREĆEMO U KODIRANJE: 4`**.

## 1. Cilj i granice

M4 je web/API evidencija osobe-radnika i njenih firmnih veza, ne korisnički nalog, obračun plaće, workday niti machine entity. Scope: `v2/apps/web`, shared package seams, M4-owned DB/worker paths. M2 owns obligations/retention policy, M3 owns workday/assignment history, M5 owns haul consumer, M1 owns memberships/sessions/ACCESS. `00-VEZE.md` bilježi handoffe.

Ne audituje se mobile UI/code/tests. Specifikacija mobile-a nije ovlaštenje za mobile izmjene. Koristiti postojeće web stranice/komponente gdje moguće; za novu stranicu/obrazac ili visual pattern zatražiti `UI-ODOBRENJE` prema RULES.

## 2. Actor, scope, read/write boundary

- Izvesti tenant, authenticated actor i role u route/service boundaryju; `companyId` iz body/query ne daje dozvolu. Svaki worker ID, supervisor, issuance, rate i history lookup mora biti u istoj firmi.
- Prije implementacije vlasnik definiše M4 vidljivost za OWNER/ADMIN, PROJECT_MANAGER, SITE_SUPERVISOR, ACCOUNTANT, SELF i `COMPANY`/`PROJECTS` session oblike. M3 policy se ne prenosi na M4 automatski.
- Lista/detail/history/rates/leave/issuances koriste jedan provjerljiv worker visibility helper. Sensitive polja se izdvajaju iz osnovnog DTO-a; bez `workers.sensitive.view` vraća se `null`/redacted shape i nijedan attachment key ne ulazi u payload.
- Profile sensitive read piše ACCESS audit; profile update traži `workers.manage`/reason prema ugovoru. Rate payload ima zasebne `workers.rates.view/manage` capability-je.
- API scope je autoritativan; skriven meni/button nije security. Druga firma i unauthenticated request se testiraju u API i DB sloju.

## 3. Worker CRUD i historija

### 3.1 API shape

- Za `PATCH /api/workers/:id` odabrati jedno: pravi sparse patch (merge s postojećim row-om prije validacije) ili eksplicitan replacement ugovor. Ne koristiti `.partial()` schema uz full-field validator/overwrite.
- `undefined` znači „ne mijenjaj“ samo na partial API-ju; eksplicitni `null` dopušten je samo za nullable polja. Required polja se validiraju na spojenom stanju, bez defaultanja izostavljenog engagementa u `PERMANENT`.
- Optimistic concurrency/version ili row-lock semantika mora spriječiti da paralelni patch izgubi polje. Audit metadata sadrži actor, field keys i reason, ne unnecessary sensitive payload.

### 3.2 History, audit i rates

- `worker_history` pokriva sva polja koja §1.7.27 navodi, kroz profile, osnovni update, active flag, bulk, offboarding i rates; svaki row sadrži old/new, actor, timestamp i reason.
- `audit_events` ostaje odvojeni compliance event. History + audit + worker/rate update se commit-uju/rollback-uju u istoj firmnoj transakciji.
- Stopa je immutable amount history: novu stopu insertovati, postojeću zatvoriti samo kroz `valid_to`; ne ažurirati iznos. Validity overlap provjerava se na app i DB granici. Payroll M6 čita stopu na workday; M4 ne računa plaću.

## 4. Bulk edit i offboarding

- Bulk team/supervisor/rate request: tenant/auth checks, učitati i validirati kompletan target set, aktivnost/hired-date, supervisor membership i rate overlap, pa uraditi sve promjene jednim transaction commitom. Ako jedan red ne valja, nula promjena; `skipped` lista ne može prikrivati partial commit. M4-04 i testni expected behavior su otvoreni dok vlasnik trijažu ne zatvori.
- Offboarding is one transaction with issuance return/write-off reason, assignment lifecycle, worker status/dates, company membership/session revocation, relevant obligations, history and audit. Ne briše worker, assignments ili workdays.
- Prije implementacije razriješiti `voided_at` naspram urednog assignment end datuma kad je M3 workday u periodu. Ne ukidati R3 guard: zabilježiti historiju, ali spriječiti novu work availability kroz odobren put.
- Odvojiti `users.is_active`, `memberships.is_active`, worker status i sessions. `keepUserAccount` ne može značiti zadržati membership/sesiju u firmi koja završava angažman. Vlasnik definiše razliku offboard vs `setWorkerActive` i reactivation.

## 5. Attachments, photo i retention

- Worker profile photo ide kroz postojeći attachment upload/read service sa provjerom worker ownership/tenant, bytes+MIME, 5 MB limit i lifecycle. Klijent ne upisuje proizvoljni `photoObjectKey` kroz običan profile PATCH.
- Proširenje attachment entity/access traži odgovarajući API permission, grants/RLS, migration, metadata schema, test i worker purge interaction. Medicinski/sensitive dokumenti ostaju M2 ownership.
- M2 policy određuje sensitive attachment retention; prije koda potvrditi fallback datum kada nema `ended_at` i da li se objekat nakon purgea mora fizički obrisati i metadata row ukloniti ili tombstone ostaje.
- Nema širokog DELETE granta. Ako row removal zahtijeva privileged cleanup, izraditi tenant-safe least-privilege worker/DB function i provjeriti `privilege-matrix.tsv`/effective ACL. Purge retry je idempotentan i ne zapisuje sadržaj u audit.

## 6. Obligations i import references

- Worker obligation responsible mapping je `workers.supervisor_id` → `supervisor.workers.user_id` → active membership same company. Explicit responsible user ima prednost. Vlasnik bira fallback za supervisor bez naloga/neaktivan/bez membership; ne koristiti actor tiho.
- Isti helper treba služiti direct create, missing obligation, import/replace i list/notifications; obaveze drugih entity type-a ne nasljeđuju worker supervisor.
- Worker workbook preview razriješi supervisor reference prije apply: existing same-company active worker, new worker in same workbook, blank, unmatched i ambiguous cases. Pokazati upozorenje/grešku prije write-a; ne postaviti `supervisor_id=NULL` tiho niti automatski spajati identitete bez sigurnog ključa.
- Import preview ostaje read-only. Apply i history/audit moraju slijediti ugovor batch transakcije koji vlasnik potvrdi za M4; postojeći general import test ne smije se pretpostaviti da pokriva supervisor references.

## 7. OZO i driving categories

- PPE templates: iskoristiti postojeći template API/service; prvo vlasnik odobrava postavke UI i interaction pattern. Izdavanje seta je atomarno, stavke ostaju pojedinačno povratne, a `sizeRequired` validira se za svaku item stavku.
- Schema ugovor treba biti XOR: single item ili template ID; ne zahtijevati `itemName` kad template već određuje nazive. DB trigger/schema validiraju sva polja koja štite integritet, ne samo `name`.
- M4 driving categories su trajni worker atributi. M4/M5 dogovaraju usage API signal `CATEGORY` za `drive_vehicle`; warning-only tok je odvojen od M2 expired licence obligation blockera.

## 8. Existing UI routes

| Uloga/tok | Postojeća površina | M4 dizajn granica |
|---|---|---|
| Uredska lista | `/ured/radnici` | Ograničeni roster, filteri i bulk actions; server scope ostaje autoritativan. |
| Profil | `/ured/radnici/[id]` | Osnovni podaci; sensitive/rates tabovi samo s capability; history čitljiva i auditovana. |
| OZO | kartica radnika + postojeći `/api/ppe-templates` | Issuance/povrat po stavkama; novi settings screen traži `UI-ODOBRENJE`. |
| Offboard | postojeći offboard dijalog | Checklist i reason; nema delete-a radnika; error je typed i rollback je potpun. |
| Photo | nepostojeći propisani upload route | Koristiti postojeći attachment UI/service, bez novog vizuelnog obrasca bez odobrenja. |

Mobile UI screen in spec is out-of-scope; no mobile design or compatibility claim.

## 9. Preostala vlasnička/tehnička pitanja

1. M4 list/detail visibility × role/session scope i active vs historical assignment.
2. Bulk all-or-nothing semantics vs current existing test; if product intent differs, spec change must be approved.
3. Assignment close/end date with existing workday and DB guard.
4. Membership/session handling, `keepUserAccount`, reactivation, separate active toggle.
5. Retention fallback and physical delete vs tombstone; attachment ACL path.
6. Supervisor responsible fallback and same-file import resolution.
7. PPE template settings UI, per-item size semantics, DB guard and DELETE/grant intent.
8. M4→M5 `CATEGORY` signal and M2 licence expiry separation.

Ovaj dizajn je prijedlog, ne odobrenje koda/migracije/UI/mobile/deploy-a. Nakon odluka slijedi `03-PLAN.md` gate, pa tek onda `KREĆEMO U KODIRANJE: 4`.
