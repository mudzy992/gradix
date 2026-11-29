# STATE — Audit mode

## Završeno
- R0 snapshot: `0bd5ed7`; tag `pre-audit-mode` pushan.
- Reset pravila: `57ec1107`; R1 arhiva; R2 kit uklonjen vlasničkim commitom `a43abb79`.
- R3: 39 zapisa u `ODLUKE.md`; među-modulske veze u `00-VEZE.md`.
- R4: historijski `--all` imao 158 nalaza u 16/23 fajla; hook probe-i očišćeni.
- Pre-R6 korekcije: `cffaa86` pushan.
- R6 M2: docs `79867d5`, `66bf245`, `848ab91`, `fe94386`, `8098d23`; veze `b97d9a9`.
- M2: 25 COVERED ankera provjerenih; 5 seeded-random citata spot-check; nijedan test pokrenut.
- R6 M1 dodatak `f940730`; docs `b1d1dd8`, `86053ba`, `890cbca`, `fa18fb4`; veze `c650e69`.
- M1: 18 COVERED ankera provjerenih; 5 seeded-random citata spot-check; nijedan test pokrenut.
- R6 M3: dodatak `2292707`, audit `018788d`, dizajn `068e00b`, plan `ca2b8ea`, matrica `71726f5`.
- M3 veze `0f9a11c`; 12 COVERED path/title ankera provjerenih; seed 20261127 uzorak od 5.
- R6 M4: dodatak `8c765d2`, audit `d983d6c`, dizajn `5f25f80`, plan `f70f3ba`, matrica `ca66dc3`.
- M4 veze `347b4db`; 16 COVERED path/title ankera provjerenih; seed 20261127 uzorak od 5.
- R4 lint log uklonjen `61a162c`; `INVENTAR.md` wrap fix `7765f23`.
- Završni `audit-lint --all`: 27 fajlova zeleno (2026-11-27).
- M1/M2/M3/M4 audit je statički; bez testova, builda, DB/RLS runtime, deploy-a ili pilota.

## U radu
- M5: 4 dokumenta završena; svaki staged `audit-lint` prošao. Bez testova, builda ili DB proba.
- M5: docs 01–04 pushani; D-040 `08b3096`, 01 `4be480a`, 02 `3656e48`, 03 `78bdcbd`, 04 `a5bc6e4`; veza `d19b85d`.

## Sljedeće
- R6 završno stanje: „Nema“; TASK-CARD i dalje navodi module 4–6. Neslaganje je sačuvano; novi zahtjev je M5–M7.
- Sljedeće: M6 pa M7; statički audit, pitanja vlasniku ostaju otvorena.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1 odluke su u `ODLUKE.md`; nema novog runtime dokaza.
- M2: aktivna/missing semantika, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: privremeni nalazi M03-F001–F015; snapshot, shared lock, correction i receipt ACL tehnički dizajn otvoren.
- M3: inventory dodjeljuje payroll M7, dok D-039 naziva paid-break obračun M6; owner alignment ostaje otvoren.
- M4: nalazi M04-F001–F012 čekaju vlasničku trijažu; posebno bulk, offboarding, retencija, supervisor i PPE.
- M5: M05-F001/F002 su statički S0 kandidati; M05-F003 S1. Testovi, DB probe i build nisu pokrenuti.
- M5: Spec kaže ispod praga `APPROVED`; create/sync vraćaju `OPEN`. Spec ne definiše da li `revise` smije odobriti — odluka otvorena.
- M5: Jednakost praga (`>=` u kodu; „iznad/ispod“ u specu) i ranije tačke 1–7 o susjednim rutama ostaju otvorene.
- M6: PM finansije poštuju sesijski `PROJECTS` opseg; PM `COMPANY` i vidljivost iznosa `WORKDAY` nisu razriješeni.
- M7: Pravilo za sedmični prekovremeni rad preko granice mjeseca nije razriješeno; ne birati bez odgovora vlasnika.
