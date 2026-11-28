# 00 — Veze između modula

M03 → M06: M3 dizajn naziva zaključani `pay_period` AFTER-trigger/`pay_corrections` tokom M6; to nije M3 source correction ni project-cost storno/zamjena (`03-radno-vrijeme-sync/02-DIZAJN.md:64-68`; `v2/packages/db/migrations/20261201110000_sweep2_locked_pay_corrections/migration.sql:5-64`).
M03 → M07: `INVENTAR.md` dodjeljuje `pay_periods`/`pay_corrections` M7; M3 dijeli WORK split/rounding helper s payroll M7. M3 dokumenti također nazivaju paid-break odluku M6: broj modula nije usaglašen (`INVENTAR.md:65-70`; `03-radno-vrijeme-sync/02-DIZAJN.md:55,68,74`).
M03 → M05/M10: M3 owns `workday`/`work_entry`; M5/M10 određuju scope i typed resolvere za druge sync entitete (`03-radno-vrijeme-sync/02-DIZAJN.md:99`).
M04 → M01: worker offboarding mora zatvoriti membership/sesije firme, odvojeno od globalnog user naloga (`04-radnici/02-DIZAJN.md:32`).
M04 → M03: odlazak mora zatvoriti buduću assignment raspoloživost bez kršenja historijskog workday guarda (`04-radnici/02-DIZAJN.md:30-31`).
M04 → M02: worker obligation odgovorni i osjetljivi attachment retencija zavise od M2 pravila (`04-radnici/02-DIZAJN.md:33,43`).
M04 → M05: vozačke kategorije su warning-only signal za M5 haul, dok istekla licenca ostaje M2 obaveza (`04-radnici/02-DIZAJN.md:51`).
M01 → M12: M1 emituje invite/reset događaje; M12 vodi shared outbox, dostavu/status i admin retry UI (`01-firme-korisnici-role-audit/02-DIZAJN.md:11`).
