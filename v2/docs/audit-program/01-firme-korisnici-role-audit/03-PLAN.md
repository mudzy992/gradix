# Modul 1 — Firma, korisnici, role i audit: plan

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [02-DIZAJN.md](02-DIZAJN.md), [RULES](../RULES.md).
**Status:** predloženi paketi; nema odobrenja za kodiranje.

## Kapija i zavisnosti

S1 redoslijed slijedi 01-F001–F004 i vlasničku trijažu D-003. Ostale odluke su D-004–D-022; ne mijenjati njihove semantike ovim planom. Prvo se mora odobriti tehnički ACL/RLS i API/schema detalj; zatim se radi u malim paketima s testovima. Kod počinje samo uz **`KREĆEMO U KODIRANJE: 1`**.

## P1 — platform principal i session gate

**Zavisnosti:** D-005–D-018; 01-F001, 01-F003, 01-F004. Ovaj paket zatvara najprije runtime privilegiju, zatim platform i tenant login putanje.

1. Predložiti tačan platform grant/RLS/preflight skup, transaction wrapper i pool kontekst; reviewati seed-trigger ponašanje pod ciljnom rolom. Migratorski URL ne ulazi u app principal.
2. Finalizovati odvojenu TOTP/challenge lifecycle shemu, API, audit i lockout wrapper prije implementacije. Zamijeniti password-only platform session putanju i povezati support grant s provjerenim, tenant-scopanim data-plane/banner.
3. U tenant passkey verify primijeniti TOTP gate prije kreiranja sesije; zadržati origin, user-verification, challenge single-use i counter kontrole.

**Prihvat:** preflight dokazuje bez viška privilegija; platform sesija ne nastaje prerano; tenant passkey test za OWNER/ADMIN/ACCOUNTANT zahtijeva faktor; support akcija ima expiry i trag. Testirati pod aplikacijskom i ciljnom platform DB rolom.

## P2 — onboarding request/response

**Zavisnosti:** 01-F002 i P1 platform principal. Uskladiti Zod, route, service i wizard s jednim ugovorom; dovršiti specifikacijskih pet koraka, vlasnika, seed i greške. Testirati invalidan payload, existing/invited owner, single-use link, konkurentni slug i rollback kroz stvarni API/service, ne ručni SQL.

**Prihvat:** jedan uspješan create proizvede jednu firmu, owner članstvo/pozivnicu, seed i audit; konflikt je `CONFLICT`; nevažeći ulaz ili pad ostavlja nula parcijalnih redova; link je izložen jednom.

## P3 — tenant prijava, lockout i sesije

**Zavisnosti:** 01-F005–F007 i D-022. Centralni auth guard primjenjuje expiry; server-side testovi prolaze kroz login/change-password API. Implementirati §1.4.19 bez miješanja s platform limiterom. `changeMembership()` treba promjenu članstva, opoziv sesija prema §1.2.11 i audit u atomskom toku; obračunati RLS i korisničke sesije kroz multi-company model, dok je izbor firme i dalje D-021.

**Prihvat:** istekli uredski nalog ne dobija puni pristup; terenska izuzeća ostaju; lockout se testira vremenski i konkurentno preko lozinke/TOTP-a; membership update invalidira sve ciljane sesije odmah; rollback ne ostavlja djelimično stanje.

## P4 — audit, pozivnice/reset i shared delivery

**Zavisnosti:** 01-F009–F010 i D-008/D-019. Klasifikovati audit akcije, tipizirati metadata i rekurzivno odbiti tajne; dodati ACCESS read writers. Izvršivu retenciju dodati tek uz audit/ACL preflight; održati dry-run i agregatni log. M1 emituje invite/reset događaje i self-service reset intent; M12 vlasnički integriše delivery/outbox/status/retry, bez dupliranja.

**Prihvat:** read ACCESS trag nema payload; retencija se može dry-runati, idempotentna je i čuva agregatni dokaz; token je hash-only/single-use; nema lažnog „poslano“ bez provajdera; outbox rezultat se vidi iz shared M12 toka.

## P5 — sesijski UI, lokalizacija i matrica prava

**Zavisnosti:** 01-F011–F013 i D-020. Povezati postojeći admin session API, ip hash/aktivnost, 2FA status i reset u detalj korisnika; dodati firmne i korisničke lokalizacijske postavke kroz contracts/DB/API/UI; prikazati sensitivity metadata u read-only permission matrix. UI ne mijenja guard.

**Prihvat:** svaka radnja provjerena server-side i auditirana; IP hash nije sirovi IP/token; preference nasljeđuju firmni default; oznake prava su vidljive i pristupačne. Novi vizuelni obrazac traži `UI-ODOBRENJE` prije implementacije.

## Dokazi koje treba dodati ili povezati

Postojeći testni ankeri su samo izvori za proširenje: `f1-access.integration.test.ts`, `passkeys.integration.test.ts`, `rbac.integration.test.ts`, `access.integration.test.ts`, `retention.integration.test.ts` i `password-policy.test.ts`. Njihov trenutni sadržaj ne pokriva sve acceptance zahtjeve iznad; nijedan nije pokrenut u ovom auditu. Dodati service/API i PostgreSQL ACL/RLS testove gdje je navedeno; UI ugovor provjeriti stvarnim wizard/session flowom.

## ODLOŽENO / van granice

- Višefirmski izbor u UI-ju je D-021; ne mijenja obavezu da se sesije ispravno opozovu.
- Tab „Dokumenti“/raspored F1-08 ima S3 po D-003; funkcionalna locale/timezone/currency polja ostaju P5.
- Shared outbox/delivery/retry je vlasništvo M12 po D-008; M1 ga ne kopira.
- Mobilni UI, drugi moduli, produkcijski pilot i stvarni runtime ACL nisu dio ovog web statičkog audita.
- Razlika „Modul 1 od 11“ naspram programa od 12 je dokumentacijska stavka, ne kodni blocker.

Ovaj plan nije promjena specifikacije ni odobrenje za implementaciju. Nakon kodne kapije, osvježiti kvalitetni registar samo stvarnim izvršenim rezultatima.
