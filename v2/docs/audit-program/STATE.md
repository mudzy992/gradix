# STATE — Audit mode

## Završeno
- R0 snapshot: `0bd5ed7`; tag `pre-audit-mode` pushan.
- Reset pravila commit: `57ec1107` pushan.
- R1: stara pravila/izvještaji sačuvani u `v2/docs/archive-rules/`.
- R2: kit kopiran; vlasnik ga je uklonio u `a43abb79`; hook path `.githooks`.
- R3: 39 zapisa iz G0/M1/M3 u `ODLUKE.md`; veze su u `00-VEZE.md`.
- R4: `--all` izvještaj historijski bilježi 158 nalaza u 16/23 fajla.
- R4: hook probe-i su očišćeni; staged web path/untracked AP Markdown odbijeni.
- Pre-R6 korekcije: `cffaa86` pushan.
- R6 M2 `01-AUDIT-DODATAK.md`: `79867d5`; `01-AUDIT.md`: `66bf245`.
- R6 M2 `02-DIZAJN.md`: `848ab91`; `03-PLAN.md`: `fe94386`.
- R6 M2 `04-MATRICA.md`: `8098d23`; cross-module veze: `b97d9a9`; sve pushano.
- M2 pregled je statički; bez testova, DB/RLS runtime, deploya ili izmjena poslovnog koda/speca.

## U radu
- R6 sljedeći: M1; četiri M1 dokumenta nisu još pregledana u ovom prolazu.
- M3: u redu R6; ranije zabilježeni race/digest/lock/purge/correction dokazi trebaju provjeru.
- M4: u redu R6; dokumenti postoje, ali ovaj audit ih još nije pregledao.

## Sljedeće
- R6: M1 → M3 → M4; po dokumentu jedan commit, push poslije svakog.
- M2 testovi nisu pokrenuti; COVERED u matrici znači samo da testni blok postoji.

## Pitanja za vlasnika
- G0: `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1/M2: access/retention i prava traže vlasničku trijažu; vidi M2 `03-PLAN.md` ODLOŽENO.
- M2: aktivna/missing semantika, višestruki projekti, approval/valid_to i resolution ostaju pitanja.
- M3: je li `pay_corrections` M6 ili M7? Dizajn kaže M6; `INVENTAR.md` kaže M7.
