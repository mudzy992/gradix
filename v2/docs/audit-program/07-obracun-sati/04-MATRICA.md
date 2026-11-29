# M07 — Matrica dokaza (sedmični prag i mjesečni obračun)

**Snimak:** 2026-11-27 · **Opseg:** WEEKLY granica mjeseca i povezane M7 kontrole. `COVERED` znači da testni blok postoji, ne da je izvršen/prošao.

| ID | Tip | Entitet/akcija | Rola | Stanje | Očekivano | Kod greške | Sloj | Test | Status |
|---|---|---|---|---|---|---|---|---|---|
| M07-001 | PRELAZ | WEEKLY obračun unutar mjeseca | ACCOUNTANT | 02–06.03; pet dana po 9 h; prag 40 | 40 h REDOVNI + 5 h PREKOVREMENI | - | API+DB | v2/apps/web/src/server/payroll-period.integration.test.ts: it("sedmični osnov daje drugu raspodjelu prekovremenog od dnevnog") | COVERED |
| M07-002 | PRELAZ | Klasifikacija sa ranijim sedmičnim minutama | ACCOUNTANT | 36 h ranije + 8 h dana; sedmični prag 40 | 4 h redovno + 4 h prekovremeno | - | API | v2/packages/domain/src/payroll-hours.test.ts: it("sedmični osnov: peti dan prelazi prag od 40 h") | COVERED |
| M07-003 | PRELAZ | Mjesečni obračun prve djelimične sedmice | ACCOUNTANT | WEEKLY; prethodni mjesec ima potvrđene sate u istoj sedmici | Mjesečni rezultat prati vlasnički potvrđeno pravilo prijenosa | - | API+DB | - | NOT_IMPLEMENTED |
| M07-004 | DOZVOLA | Vlastiti payroll read; iznosne linije | ACCOUNTANT (vezan za worker) | OPEN pa APPROVED; actor vezan na worker zapis | Vlastiti sati; linije/iznosi tek nakon odobrenja | - | API+DB | v2/apps/web/src/server/payroll-period.integration.test.ts: it("Moj obračun: radnik vidi svoje sate, iznose tek kad je period odobren") | COVERED |
| M07-005 | VEZA | M7 knjiži M6 WORKDAY trošak jednom | ACCOUNTANT | Ponovni izračun iste mjesečne evidencije | Nema duplog ledger reda; iznos ostaje vezan za dan | - | API+DB | v2/apps/web/src/server/payroll-period.integration.test.ts: it("trošak rada: cost_entries nastaje jednom po danu, ponovni izračun ne duplira") | COVERED |
| M07-006 | UNOS | Nedostaje važeća satnica na datum rada | ACCOUNTANT | Potvrđeni sati; satnica nije unesena | RATE_MISSING, iznos null, odobrenje blokirano | RATE_MISSING | API+DB | v2/apps/web/src/server/payroll-period.integration.test.ts: it("RATE_MISSING: nema satnice → linija bez iznosa i blokirano odobrenje") | COVERED |

## Ograničenja dokaza

M07-001/002 pokrivaju puni sedmični prag i domenski `priorWeekMinutes`, ali ne dokazuju da mjesečni servis učitava sate iz prethodnog mjeseca. M07-003 nema test. Nijedan navedeni test nije pokrenut; nema DB probe, builda, deploya ili pilota.
