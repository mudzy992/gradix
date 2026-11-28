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
- R6 M3 dodatak `2292707`; audit `018788d`; dizajn `068e00b`; plan `ca2b8ea`; matrica `71726f5`.
- M3 veze osvježene: `0f9a11c`; 12 COVERED putanja/naslova provjerenih, seed 20261127 uzorak od 5.
- M2/M1/M3 audit je statički; bez testova, builda, DB/RLS runtime, deploy-a ili pilota.

## U radu
- R6 M4 je sljedeći po ovlaštenom redoslijedu.
- `R4-audit-lint-all.txt` ostaje do završnog R6 `--all` lint koraka.

## Sljedeće
- Auditirati M4; ažurirati četiri dokumenta i veze gdje je potrebno.
- Commit/push svakog dokumenta zasebno uz staged lint i diff-check.
- Na kraju ukloniti R4 lint log, pokrenuti `--all` iz repo root-a i prijaviti broj zelenih fajlova.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1 odluke su u `ODLUKE.md`; nema novog runtime dokaza.
- M2: aktivna/missing semantika, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: privremeni nalazi M03-F001–F015; otvoren je tehnički dizajn za snapshot, shared lock, corrections i receipt ACL.
- M3: inventory dodjeljuje payroll M7, dok D-039 naziva paid-break obračun M6; owner alignment ostaje otvoren.
