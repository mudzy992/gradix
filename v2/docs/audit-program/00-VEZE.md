# 00 — Veze između modula

M03 → M06: M3 correction dizajn odvaja workday source od project-ledger korekcije; zaključani payroll trigger nije M3 correction ni cost-entry storno (`03-radno-vrijeme-sync/02-DIZAJN.md:36-40`; `v2/packages/db/migrations/20261201110000_sweep2_locked_pay_corrections/migration.sql:5-64`).
M03 → M07: `INVENTAR.md` dodjeljuje `pay_periods`/`pay_corrections` M7; M3 dijeli WORK split/rounding helper s payrollom. D-039 označava paid-break obračun kao M6, pa ownership broja modula ostaje neusaglašen (`INVENTAR.md:65-70`; `03-radno-vrijeme-sync/02-DIZAJN.md:38,66`; `ODLUKE.md:D-039`).
M03 → M05/M10: M3 shared conflict lifecycle pokriva `workday`/`work_entry`; M5/M10 određuju scope i isporučuju typed resolvere za svoje sync entitete (`03-radno-vrijeme-sync/02-DIZAJN.md:42-46`; `ODLUKE.md:D-032`).
M04 → M01: worker offboarding odvaja company membership/sesije od globalnog user naloga (`04-radnici/02-DIZAJN.md:38-40`).
M04 → M03: offboarding mora završiti buduću assignment raspoloživost, čuvajući workday/assignment historiju i R3 guard (`04-radnici/02-DIZAJN.md:38-39`).
M04 → M02: worker obligation responsible mapping i sensitive attachment retention ostaju M2 policy boundary (`04-radnici/02-DIZAJN.md:45-47,51-54`).
M04 → M05: M4 driving category signal za M5 haul je odvojen od M2 expired-licence obligation (`04-radnici/02-DIZAJN.md:58-60`).
M01 → M12: M1 trenutno vraća pozivni/reset link za ručno slanje (01-F010); budući event handoff ostaje M1, a shared outbox/dostava/status/retry je M12 prema D-008 (`01-firme-korisnici-role-audit/01-AUDIT.md:37`; `01-firme-korisnici-role-audit/02-DIZAJN.md:33-38`). M12 nije auditiran ovdje.
M02 → M01: M2 sensitive attachment read/retention traže M1 ACCESS writer; M1 nije našao read writer niti audit purge, a M2 URL/purge nalaz je statički (`01-firme-korisnici-role-audit/01-AUDIT.md:34-35`; `02-obaveze-s-rokom/01-AUDIT.md:27-29`; `../specs/01-firme-korisnici-role-audit.md:76`).
M02 → M05: M2 `canUseEntity` odluka se troši u haul i machine-hours; M2 matrica razlikuje service decision od punog write-path dokaza (`02-obaveze-s-rokom/04-MATRICA.md:35-36`). M5 nije auditiran ovdje.
M02 → M08: `tender_submit` traži M2 blokadu u M8 status upisu; M2 nalaz 02-F002/04-MATRICA M02-029 je samo granica integracije (`02-obaveze-s-rokom/01-AUDIT.md:19-21`; `02-obaveze-s-rokom/04-MATRICA.md:37`). M8 nije auditiran ovdje.
M02 → M12: M2 reminder worker zavisi od M12 shared notification/delivery/resolution ugovora; M2-F008 je nalaz interfejsa, ne audit M12 servisa (`02-obaveze-s-rokom/01-AUDIT.md:43-45`).
M05 → M09: D-040 traži da `POST /api/service-orders` veže kvar tek nakon OWNER/ADMIN approve toka; M9 provjerava vezu, ne status, a F8 test očekuje 200 za `OPEN` kvar (`service-order-service.ts:191-197`; `f8-service-orders.integration.test.ts:631-648`). M9 nije auditiran u cjelini. Spec 05 §1.6.25 kaže Modul 8, inventar i kod vode servisne naloge kao M9.
