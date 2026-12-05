# STATE — M06

## Završeno
- M06 S2 helper, rute, testovi i matrica su na `origin/arena/7b5ea9bf-gradix` (`dc019d55e4eceb5740c35ef4e21e55d8fe759c23`).
- Matrica ima 35 `COVERED` redova; runtime DB izlaz postoji za M06 integracioni fajl, ostale DB reference nisu izvršene.
- Zadnji puni web run: 100 fajlova prošlo/79 preskočeno; 466 testova prošlo/556 preskočeno.

## U radu
- M06 = **čeka vlasničku potvrdu**; ciljano DB dokazivanje F002 je završeno, šira provjera nije.
- M06-F001 ostaje privremeni S0; M06-F002 je privremeni S2 do vlasničke potvrde težine.
- M06 DB fajl nakon ispravke: 7/0/0; baseline F002: 6/1/0, `comments: []` uz seed komentar B.
- Ostalih osam DB komandi, širi RLS runtime, deploy i pilot nisu provjereni.
- Postojeći role gateovi nisu prošireni; PM `COMPANY` opseg i WORKDAY iznosi ostaju neriješeni.
- D-044 je vraćen na tekst iz `739b27a`, uz datum `2026-11-27` i oznaku `(provjeriti)`.
- Mobilni test `material-issue.screen` pada; zaseban CI korak ga izoluje; glavni korak isključuje `@gradix/mobile` (privremeni vlasnički izuzetak).

## Sljedeće
1. Vlasnik potvrđuje privremenu S2 težinu M06-F002 i pregled projektnih opsega.
2. Po potrebi pokrenuti preostalih osam DB komandi iz [`M06-DB-DOKAZ.md`](06-projekti/M06-DB-DOKAZ.md).
3. Zabilježiti ishode; F001 zatvoriti tek nakon vlasničke potvrde i potpunog dokaza.

## Pitanja za vlasnika
- Dostaviti izvorni dokaz za D-044 ako datum ili obim odluke treba drugačije evidentirati.
- Potvrditi M06-F002 privremeni S2: baseline tijelo je imalo `comments: []`; nakon ispravke GET vraća 404 `NOT_FOUND`.
