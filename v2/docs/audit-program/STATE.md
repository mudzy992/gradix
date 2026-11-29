# STATE — Audit mode

## Završeno
- R0 snapshot: `0bd5ed7`; tag `pre-audit-mode` pushan.
- Reset pravila: `57ec1107`; R1 arhiva; R2 kit uklonjen vlasničkim commitom `a43abb79`.
- R3: 39 odluka u `ODLUKE.md`; među-modulske veze u `00-VEZE.md`.
- R4: historijski `--all` imao 158 nalaza u 16/23 fajla; hook probe-i očišćeni.
- Pre-R6 korekcije: `cffaa86` pushan.
- R6 M1/M2: dokumenti, veze i dodaci završeni; 18/25 COVERED ankera i 5 seeded uzoraka po modulu.
- R6 M3/M4: dodaci, četiri dokumenta i veze završeni; 12/16 COVERED ankera, 5 uzoraka po modulu.
- R4 lint log uklonjen `61a162c`; `INVENTAR.md` wrap fix `7765f23`.
- M1–M4 audit je statički; bez testova, builda, DB/RLS runtime, deploy-a ili pilota.
- M5: matrica rewrite 44 slučaja; M05-F001/F002 statički S0, M05-F003 S1; testovi nisu pokrenuti.
- M6: četiri dokumenta pushana; D-041 `028f8c0`; M06-F001 S0 privremena po D-041/D-043; F5 RLS tenant-only.
- M7: četiri dokumenta osvježena/pushana; M07-F001 S1, M07-F002 S2; matrica ima 60 slučajeva.
- M5–M8: statički; bez testova/builda/DB probe/deploya/pilota. M8 docs: 5086f18, 218c9f9, 0c586cd, 118217a; F001–F003 S0, F004 S1 (temp).
- TASK-CARD sesije 4 pushan `cda989c`; korekcije do `45c6410` pushane.

## U radu
- M09: statički audit završen, F001–F009 privremeni; četiri dokumenta i međumodulske veze pushane.
- Bez testova/builda/DB-RLS probe/deploya/pilota; poslovni kod nije mijenjan.

## Sljedeće
- Nastaviti M10–M12, zatim `00-UKRSTENO.md` po TASK-CARD.
- M09 role/cancel/scope ostaju otvoreni dok nema vlasničkog dokaza.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1 odluke su u `ODLUKE.md`; nema novog runtime dokaza.
- M2: aktivna/missing semantika, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: privremeni nalazi M03-F001–F015; snapshot, shared lock, correction i receipt ACL dizajn otvoren.
- M3: inventory dodjeljuje payroll M7, dok D-039 naziva paid-break obračun M6; alignment ostaje otvoren.
- M4: nalazi M04-F001–F012 čekaju trijažu; posebno bulk, offboarding, retencija, supervisor i PPE.
- M5: M05-F001/F002 su statički S0 kandidati; M05-F003 S1. Threshold, podprag i susjedne rute otvoreni.
- M5: ispod praga spec kaže `APPROVED`, create/sync vraćaju `OPEN`; revise, podprag i jednakost `>=` otvoreni.
- M6: M06-F001 S0 privremena; read/budget/storno putanje i F5 RLS pokazuju tenant-only, ne PROJECTS scope.
- M6: PM `COMPANY`/WORKDAY iznosi ostaju otvoreni; M06 nalaz nije runtime potvrđen.
- M7: M07-F001 S1; WEEKLY pravilo za sedmicu preko mjeseca i test ostaju otvoreni.
- M7: M07-F002 S2; D-042 role split ima dokazni plan, ali nema dekodiranih export testova po ulozi.
- M8: CLIENT/`partner_roles` (M11) i garancijski podsjetnik (M12) su otvoreni; F001–F004 su statički nalazi.
- M9: F001–F003 S0, F004–F008 S1, F009 S2 privremeni; dodatne role, cancel/reject i COMPANY-scope pažnje otvoreni.
