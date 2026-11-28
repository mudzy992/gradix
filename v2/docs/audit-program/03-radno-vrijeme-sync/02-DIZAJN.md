# M03 — Radno vrijeme, terenski unos i sync: ciljni dizajn

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [specifikacija 03](../../specs/03-radno-vrijeme-sync.md), [RULES](../RULES.md).

**Status:** prijedlog za web/API; nije odobren za implementaciju. Vlasnički policy se vodi isključivo u `../ODLUKE.md` (D-023–D-039); ovaj dokument ne prepričava odluke. Zaključana specifikacija ostaje neizmijenjena.

## 1. Granice

Predmet su `v2/apps/web`, potrebni `v2/packages/*`, migracije/ACL i workday/sync worker. Mobile, `v1/` i infra nisu u scopeu. Koristiti postojeće stranice i komponente; svaki novi vizuelni obrazac čeka UI-odobrenje iz RULES. Poslovni kod ostaje netaknut do fraze **`KREĆEMO U KODIRANJE: 3`**.

Dizajn mora se uskladiti sa D-023–D-039 prije kodne faze. To su policy reference, a ne dokaz ponašanja postojećeg koda. M5/M10 entiteti i M6/M7 obračunske granice ostaju odvojeni vlasnički ugovori (`00-VEZE.md`).

## 2. Server-side identitet, scope i read model

- Route/service sloj izvodi actor, role, tenant i efektivni scope iz session context-a; `workerIds`, `projectId` i scope iz query/body nisu granica ovlasti.
- Jedan server-side scope resolver koristi se na week view, day list/detail, `setDayKind`, single/bulk confirm, week decide/lock i M3 conflict list/detail/resolve. Resolve uvijek provjerava konkretnog radnika/projekat i tenant.
- Response model sadrži samo potrebna polja dana, WORK segmenata, statusa, assignment/review flagova i konflikata. Uredski warning mora doći iz istog projection-a koji crta pregled, ne iz timer-only odgovora.
- PROJECTS historijski pregled dobija roster iz assignment intervala na datum rada, a ne trenutnog assignment seta. Week key se kanonizuje na ponedjeljak u server-side API boundaryju. Policy references: D-023, D-028, D-038.
- Brane se cross-company zahtjevi kroz `withCompany`, RLS i least-privilege ACL; UI skrivanje nije kontrola pristupa.

## 3. Timer, entry i idempotency

- Timer command prima typed action, canonical company business date, očekivanu day/header verziju i event identitet. Server koristi company timezone i server clock prema clock-source pravilima iz D-027; ručni historical write ima zaseban auditujući path.
- Start/pause/resume/finish ciljaju `workday_id` i tačan segment. Ne tražiti generički OPEN segment po workeru; izmjena starog dana mora biti eksplicitna radnja, ne nuspojava današnjeg zahtjeva.
- Idempotency storage mora biti jedinstven po tenant/actor-or-worker/key, te vezati action, normalizovani payload i business date; isti zahtjev vraća zapamćeni ishod, key reuse s drugim sadržajem se odbija prije mutacije. Trenutni `work_entries.id` lookup nije dovoljan za pauzu/završetak.
- Izmjene zaglavlja/entry-a nose concurrency token koji prati stvarno izmijenjeni red. Lock/version protokol mora biti dogovoren sa week approval i sync writer-ima; transaction atomicity sama nije freshness check.
- Contract validation odbija nevaljan datum/vrijeme prije SQL cast-a. Overlap constraint ostaje DB zaštita, a API mapira konflikt u stabilan korisnički rezultat bez SQLSTATE/INTERNAL curenja.

## 4. Confirm, sedmica i reviewed evidence

- Single i bulk confirm koriste isti server-side scope/readiness helper i isti transaction boundary. Prije mutacije provjeriti actor/worker vezu, canonical day/status, week state, aktivne segmente i sve relevantne open conflicts. Potvrda, ledger booking i audit uspijevaju ili rollback-uju zajedno. Policy ref: D-024–D-026.
- Week GET vraća canonical `review_projection` koji koristi i grid/CSV. Projection verzionira serialization i zaokruživanje, prikazuje potrebne worker-day slotove/status/minute/warnings/conflicts i uključuje source references/verzije, effective scope i `asOf` kada state zavisi od vremena.
- POST decision ponovo izvodi reviewer/scope i izvorno stanje u istom dogovorenom serialization lock-u kao svi writer-i koji mogu promijeniti projekciju. Digest mismatch nema decision/cost/audit side-effect; prihvaćeni snapshot, reviewer, decision/reason i dispositione čuvaju se append-only. Tačan JSON shape, hash canonicalization, disposition enum, history tabela i upotreba postojećeg `reviewed_snapshot` ostaju tehnički otvoreni. Policy refs: D-029–D-030.
- Lock protokol mora pokriti timer/forgotten close, sync entry/day, conflict create/resolve, confirm/bulk, week decision, roster/assignment i sva projection settings. Lokalni row/advisory lockovi nisu dokaz zajedničkog week barrier-a. GET mora imati koherentan database snapshot; isolation level se definiše eksplicitno, ne pretpostavlja.

## 5. Izračun, vrste dana i corrections

- Jedan domen helper razdvaja `WORK`/`BREAK`, siječe WORK interval po company timezone i day/week boundary, pa primjenjuje company rounding. Day view, week view i CSV koriste isti rezultat. Plaćene pauze/payroll kategorizacija ostaju na M6/M7 boundaryju; `00-VEZE.md` bilježi trenutni vlasnički nesklad. Policy refs: D-031, D-039.
- `day_kind` izmjene idu kroz tipizirani revision sa base version, razlogom i auditom. Prije confirm/booking treba definisati konzistentnost sa postojećim WORK segmentima i cost source-om. Nakon confirm/booking, correction je odvojen i append-only; projektni cost reversal/replacement mora biti vezan za source correction ID. Tačan ledger workflow ostaje za tehnički dogovor. Policy refs: D-036–D-037.
- M6 payroll `pay_corrections` AFTER trigger nije M3 workday immutability ni project `cost_entries` reconciliation (`00-VEZE.md`). Holiday suggestion koristi firmni business date i exact tenant lookup; ne mijenja automatski dan. API/read/UI oblik i historijski holiday snapshot ostaju otvoreni.

## 6. Sync conflict, provenance i retention

- M3 shared conflict writer prima typed `(entity_type, entity_id)`; M3 resolver pokriva workday/work_entry. M5/M10 vlasnici određuju scope i isporučuju svoj typed resolver. Nepodržan tip ostaje vidljiv/open, bez pogrešnog time editor-a. Policy ref: D-032.
- Push path čuva original UTC instant, offset i segment source. Server-side checks razlikuju timer events od replay event time-a; replay gate mora biti isti za oba M3 payload tipa. Policy refs: D-026–D-027, D-033–D-035.
- Receipt cleanup prati company retention uz permanentni minimal replay identity/hash. Predloženi uski tenant-scoped DB entrypoint vraća samo broj, provjerava `app.company_id`, koristi ograničene batch-e/`SKIP LOCKED` i ne dodaje direktni UPDATE/DELETE ACL. Worker enumeriše ID svih firmi bez mijenjanja active-only helpera. Backfill/expiry pravilo je D-033–D-034; SECURITY DEFINER/ACL detalji zahtijevaju DB review.

## 7. Postojeći web tokovi

| Uloga/tok | Postojeća površina | Ciljno ponašanje i granica |
|---|---|---|
| Radnik | `/api/workdays/timer`, `/api/me/day` | Prikazuje današnji timer i stare otvorene dane; akcija cilja izabrani dan/segment. Ne uvoditi novu mobilnu površinu u ovom auditu. |
| Šef gradilišta | `/ured/radni-dani`, `confirm-bulk` | Lista samo dozvoljeni scope; day action/confirm ima isti readiness kao group action; warning/conflict je vidljiv. |
| Ured/PM | `/ured/radni-dani/sedmica` | Week projection, statusi, sume, CSV i decision evidence dolaze iz istog server snapshot-a. |
| Conflict reviewer | `/ured/sukobi`, `/ured/sukobi/[id]` | Entity type/key i resolver su vidljivi; action set zavisi od typed entity handlera i server scope-a. |

Ne dodavati nove UI komponente ili navigaciju bez odobrenja. Statički audit nije vizuelni pregled niti accessibility/runtime dokaz.

## 8. Nerazriješene tehničke odluke

1. Week projection schema/version, complete source vector, canonical JSON/hash, `asOf`, disposition enum i history persistence.
2. Shared lock/transaction protocol i potpuni popis writer-a, uključujući roster/assignment i race između GET/POST.
3. Timer command receipt storage/retention i način vraćanja identičnog response-a za sve actione.
4. Correction record i ledger reconciliation model, uključujući M6 payroll boundary.
5. Receipt purge SECURITY DEFINER ownership, grants, tenant preflight i legacy expiry migration.
6. Holiday marker/snapshot semantika; paid-break owner mismatch M6/M7 u `00-VEZE.md`.

Nijedno otvoreno pitanje ne mijenja zaključanu specifikaciju automatski. Dizajn ne predstavlja odobrenje koda, migracije, mobile promjene ili deploy-a.
