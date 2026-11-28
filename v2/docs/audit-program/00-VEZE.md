# 00 — Veze između modula

M03 → M06: M3 correction dizajn odvaja workday source od project-ledger korekcije; zaključani payroll trigger nije M3 correction ni cost-entry storno (`03-radno-vrijeme-sync/02-DIZAJN.md:36-40`; `v2/packages/db/migrations/20261201110000_sweep2_locked_pay_corrections/migration.sql:5-64`).
M03 → M07: `INVENTAR.md` dodjeljuje `pay_periods`/`pay_corrections` M7; M3 dijeli WORK split/rounding helper s payrollom. D-039 označava paid-break obračun kao M6, pa ownership broja modula ostaje neusaglašen (`INVENTAR.md:65-70`; `03-radno-vrijeme-sync/02-DIZAJN.md:38,66`; `ODLUKE.md:D-039`).
M03 → M05/M10: M3 shared conflict lifecycle pokriva `workday`/`work_entry`; M5/M10 određuju scope i isporučuju typed resolvere za svoje sync entitete (`03-radno-vrijeme-sync/02-DIZAJN.md:42-46`; `ODLUKE.md:D-032`).
M04 → M01: worker offboarding mora zatvoriti membership/sesije firme, odvojeno od globalnog user naloga (`04-radnici/02-DIZAJN.md:32`).
M04 → M03: odlazak mora zatvoriti buduću assignment raspoloživost bez kršenja historijskog workday guarda (`04-radnici/02-DIZAJN.md:30-31`).
M04 → M02: worker obligation odgovorni i osjetljivi attachment retencija zavise od M2 pravila (`04-radnici/02-DIZAJN.md:33,43`).
M04 → M05: vozačke kategorije su warning-only signal za M5 haul, dok istekla licenca ostaje M2 obaveza (`04-radnici/02-DIZAJN.md:51`).
M01 → M12: M1 trenutno vraća pozivni/reset link za ručno slanje (01-F010); budući event handoff ostaje M1, a shared outbox/dostava/status/retry je M12 prema D-008 (`01-firme-korisnici-role-audit/01-AUDIT.md:37`; `01-firme-korisnici-role-audit/02-DIZAJN.md:33-38`). M12 nije auditiran ovdje.
M02 → M01: M2 sensitive attachment read/retention traže M1 ACCESS writer; M1 nije našao read writer niti audit purge, a M2 URL/purge nalaz je statički (`01-firme-korisnici-role-audit/01-AUDIT.md:34-35`; `02-obaveze-s-rokom/01-AUDIT.md:27-29`; `../specs/01-firme-korisnici-role-audit.md:76`).
M02 → M05: M2 `canUseEntity` odluka se troši u haul i machine-hours; M2 matrica razlikuje service decision od punog write-path dokaza (`02-obaveze-s-rokom/04-MATRICA.md:35-36`). M5 nije auditiran ovdje.
M02 → M08: `tender_submit` traži M2 blokadu u M8 status upisu; M2 nalaz 02-F002/04-MATRICA M02-029 je samo granica integracije (`02-obaveze-s-rokom/01-AUDIT.md:19-21`; `02-obaveze-s-rokom/04-MATRICA.md:37`). M8 nije auditiran ovdje.
M02 → M12: M2 reminder worker zavisi od M12 shared notification/delivery/resolution ugovora; M2-F008 je nalaz interfejsa, ne audit M12 servisa (`02-obaveze-s-rokom/01-AUDIT.md:43-45`).
