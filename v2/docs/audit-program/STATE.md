# STATE — Audit mode

## Završeno
- R0 snapshot `0bd5ed7`; tag `pre-audit-mode` pushan; R1 arhiva, R2 kit uklonjen `a43abb79`.
- Reset pravila `57ec1107`; R3: 39 odluka i međumodulske veze u `ODLUKE.md`/`00-VEZE.md`.
- R4 historijski `--all`: 158 nalaza u 16/23 fajla; hook probe očišćeni; pre-R6 `cffaa86` pushan.
- R6 M1/M2: dokumenti, veze i dodaci; 18/25 COVERED ankera i 5 seeded uzoraka po modulu.
- R6 M3/M4: dodaci, četiri dokumenta i veze; 12/16 COVERED ankera i 5 uzoraka po modulu.
- R4 lint log uklonjen `61a162c`; `INVENTAR.md` wrap fix `7765f23`.
- M1–M4 audit statički; bez testova, builda, DB/RLS probe, deploya ili pilota.
- M5: matrica 44 slučaja; F001/F002 S0 privremeni, F003 S1; testovi nisu pokrenuti.
- M6: četiri dokumenta pushana; D-041 `028f8c0`; F001 S0 privremena po D-041/D-043; F5 RLS tenant-only.
- M7: četiri dokumenta pushana; F001 S1, F002 S2; matrica ima 60 slučajeva.
- M5–M8 statički, bez runtime provjera; M8 docs `5086f18`, `218c9f9`, `0c586cd`, `118217a`; F001–F003 S0, F004 S1 privremeni.
- TASK-CARD sesije 4 `cda989c`; korekcije do `45c6410` pushane.
- M09 statički; F001–F009 privremeni; četiri dokumenta i veze pushane.
- M10: četiri dokumenta i veze pushane; commits `43652ec`, `802bfe4`, `4578dab`, `566eb37`, `75599a9`, `3afc8a0`, `39092fa`.
- M10 nalazi F001–F010/F012 S1 i F011 S2, svi privremeni; testovi/build/DB-RLS/deploy/pilot nisu pokrenuti.

## U radu
- Nema poslovnog koda u izmjeni; M10 audit ostaje statički dok se planirane provjere ne pokrenu.

## Sljedeće
- Nastaviti M11, zatim M12 i `00-UKRSTENO.md` po TASK-CARD.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1 odluke su u `ODLUKE.md`; novi runtime dokaz nije pribavljen.
- M2: active/missing, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: F001–F015 privremeni; snapshot, shared lock, correction i receipt ACL dizajn otvoren.
- M3: payroll je u inventaru M7, ali D-039 naziva paid-break obračun M6; uskladiti ownership.
- M4: F001–F012 čekaju trijažu; posebno bulk, offboarding, retencija, supervisor i PPE.
- M5: F001/F002 S0 kandidati, F003 S1; prag, podprag i susjedne rute otvoreni.
- M5: ispod praga spec kaže `APPROVED`, create/sync daju `OPEN`; revise i jednakost `>=` otvoreni.
- M6: F001 S0 privremena; read/budget/storno su tenant-only, ne PROJECTS; PM COMPANY i WORKDAY iznosi otvoreni.
- M7: F001 S1 (WEEKLY preko mjeseca); F002 S2 (D-042) bez testova exporta po ulozi.
- M8: CLIENT/`partner_roles` (M11) i garancijski podsjetnik (M12) otvoreni; F001–F004 statički.
- M9: F001–F003 S0, F004–F008 S1, F009 S2 privremeni; role, cancel/reject i COMPANY scope otvoreni.
- M10: role/spec F005, `HSE_REPORT`/M2 F004, authority datum F006, audit F007 i KPI imenilac F008 čekaju potvrdu.
- M10: F001 conflict resolver/obavijesti, F002 prilozi, F003 PDF format, F009/F010/F012 količina/idempotency i F011 datum nisu runtime potvrđeni.
