# STATE — Audit mode

## Završeno
- R0 snapshot: `0bd5ed7`; tag `pre-audit-mode` pushan.
- Reset pravila commit: `57ec1107` pushan.
- R1: stara pravila/izvještaji sačuvani u `v2/docs/archive-rules/`.
- R2: kit kopiran byte-identično; vlasnik ga je uklonio u `a43abb79`; hook path `.githooks`.
- R3: 39 zapisa iz G0/M1/M3 u `ODLUKE.md`; pronađene veze su u `00-VEZE.md`.
- R4: `--all` izlaz u `R4-audit-lint-all.txt`; 158 grešaka u 16 od 23 fajla; novi reset dokumenti prolaze.
- R4: hook prolazi validan staged set; odbija staged web putanju i untracked AP Markdown; probe-i su očišćeni.
- Nije pokrenut audit modula; nema izmjena poslovnog koda ili specifikacija.

## U radu
- M3: ZAMRZNUT — fale role/R3-race, digest/lock, purge ACL i correction/holiday dokazi.
- M1/M2/M4 postojeći dokumenti nisu zatvoreni; reset nije pokrenuo njihove testove ili audit.

## Sljedeće
- R6: M2 → M1 → M3 → M4; jedan fajl po commitu, push poslije svakog.

## Pitanja za vlasnika
- G0: F10 `pilot-ready` ref/deploy i C.1 odobrenje ostaju nerazjašnjeni.
- M1/M3 politike su odluke, ne runtime dokaz; postojeći tehnički detalji ostaju otvoreni.
- M3: je li `pay_corrections` M6 ili M7? Dizajn kaže M6; `INVENTAR.md` kaže M7.

Sljedeći korak: R6 — M2
