# STATE — Audit mode

## Završeno
- R0 snapshot: `0bd5ed7`; tag `pre-audit-mode` pushan.
- Reset pravila: `57ec1107`; R1 arhiva; R2 kit uklonjen vlasničkim commitom `a43abb79`.
- R3: 39 zapisa u `ODLUKE.md`; među-modulske veze u `00-VEZE.md`.
- R4: historijski `--all` imao 158 nalaza u 16/23 fajla; hook probe-i očišćeni.
- Pre-R6 korekcije: `cffaa86` pushan.
- R6 M2 docs: `79867d5`, `66bf245`, `848ab91`, `fe94386`, `8098d23`; veze `b97d9a9`.
- M2 `02-DIZAJN` pregledan: postojeći sadržaj pokriva nalaze; nakon rules-link fixa nije trebala dalja izmjena.
- M2 matrica: 25 COVERED redova; svi test naslovi/putevi su tačni; 5 seeded-random redova spot-checkano.
- R6 M1 dodatak `f940730`; četiri dokumenta: `b1d1dd8`, `86053ba`, `890cbca`, `fa18fb4`; veze `c650e69`.
- M1 matrica: 18 COVERED redova sa tačnim naslovima/putevima; 5 seeded-random redova spot-checkano.
- M1/M2 audit je statički; nijedan test, build, DB/RLS runtime, deploy ili pilot nije pokrenut.

## U radu
- R6 sljedeći: M3; dokumenti još nisu pregledani u ovom prolazu.
- M4 je poslije M3; dokumenti postoje, ali ih ovaj audit još nije osvježio.
- `R4-audit-lint-all.txt` ostaje do završnog R6 `--all` lint koraka.

## Sljedeće
- R6 redoslijed: M3 → M4; commit/push svakog dokumenta zasebno.
- Na kraju ukloniti R4 lint log, pokrenuti `--all` iz repo root-a i prijaviti stvarni broj zelenih fajlova.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1 odluke su u `ODLUKE.md`; nema novog runtime dokaza.
- M2: aktivna/missing semantika, više projekata, approval/valid_to i notification resolution ostaju otvoreni.
- M3: `pay_corrections` M6/M7 nije usaglašeno (`02-DIZAJN.md` naspram `INVENTAR.md`).
