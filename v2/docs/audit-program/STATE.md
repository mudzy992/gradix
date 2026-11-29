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
- R6 M2 → M1 → M3 → M4 je završen; konačna lint provjera zelena.

## Sljedeće
- Nema; R6 audit je završen i izvještaj je spreman.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1 odluke su u `ODLUKE.md`; nema novog runtime dokaza.
- M2: aktivna/missing semantika, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: privremeni nalazi M03-F001–F015; snapshot, shared lock, correction i receipt ACL tehnički dizajn otvoren.
- M3: inventory dodjeljuje payroll M7, dok D-039 naziva paid-break obračun M6; owner alignment ostaje otvoren.
- M4: nalazi M04-F001–F012 čekaju vlasničku trijažu; posebno bulk, offboarding, retencija, supervisor i PPE.
- M5: D-040 je unesen; DB guard i veza sa servisnim nalogom još se provjeravaju.
- M5: §1.6/24 kaže ispod praga odmah `APPROVED`; ne definiše revise, a create sada daje `OPEN`. Tražiti odluku vlasnika.
