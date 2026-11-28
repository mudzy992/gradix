# Modul 1 — Firma, korisnici, role i audit: ciljni dizajn

**Snimak:** 2026-11-27 · **Osnova:** [01-AUDIT.md](01-AUDIT.md), [spec 01](../../specs/01-firme-korisnici-role-audit.md), [RULES](../RULES.md).
**Status:** prijedlog za pregled; nema odobrenja za kod, migraciju, UI ili deploy.

## 1. Cilj i granice

Zatvoriti prijavu, identitet, članstva, platformu, sesije, audit i postavke uz postojeći tenant/RLS model. Ugovor je zaključana specifikacija 01; ovaj dokument je ne mijenja. Mobilni UI i drugi moduli nisu auditirani.

Odluke se referenciraju, ne prepričavaju: težine D-003; tenant/platform MFA D-004–D-005 i D-010–D-018; platform DB D-006–D-007; M1/M12 delivery D-008; support D-009; retencija D-019; lokalizacija D-020; multi-company izbor D-021; tenant lockout D-022.

## 2. Platforma, login i support

- Zamijeniti trenutnu platform konekciju iz `platform-service.ts` odobrenom zasebnom runtime granicom. Svaki poziv dobija usku, eksplicitnu operaciju i tenant cilj gdje treba; ne koristiti migratorsku konekciju kao aplikacijski principal. Vlasnički DB boundary i threat model su D-006–D-007.
- Uvesti jedan platform transakcijski wrapper koji postavlja samo operacijski kontekst, radi posao, pa commit/rollback. Izraditi kolonski ACL, operation-scoped RLS i zaseban preflight; testirati seed trigger i pool reset pod ciljnim principalom prije prihvatanja.
- Platform login ne izdaje `platform_sessions` ni cookie dok lifecycle iz D-005/D-010–D-018 ne potvrdi potreban faktor. Ugovor route/UI-a treba razlikovati password check, pre-auth, enrollment, factor verification i završenu sesiju; bez fallbacka na staru password-only putanju.
- Support grant sam po sebi nije data-plane. Ciljni tok provjerava aktivan, vremenski ograničen grant pri svakoj podržanoj radnji, čuva firmni tenant kontekst i piše ACCESS trag; firmni banner čita važeći grant kroz tenant putanju. Zabraniti opći support SELECT ili tihi pristup.

## 3. Onboarding firme

Koristiti jednu Zod request/response definiciju iz contracts paketa u UI-ju i route-u. Polja vlasnika, owner status, invitation link i seed sažetak moraju imati jedan oblik; ne slati neupisana `email`, `phone` ili `note` polja. Sadržaj čarobnjaka prati pet koraka iz speca §1.10/§4.2, uz postojeće komponente.

Servis ostaje jedna tenant-safe transakcija: firma, postojeći OWNER ili jednokratna pozivnica, odobreni seed, audit. Unique slug konflikt postaje kontrolisan `CONFLICT`; rollback ne ostavlja parcijalnu firmu. Sirovi link se vraća/prikazuje samo jednom, bez tvrdnje da je poslan email. Contract/API/UI E2E i konkurentni slug test dodati tek poslije kodne kapije.

## 4. Tenant prijava i sesije

- Koristiti centralni auth guard za `password_expires_at` prema specu §1.4.20; istekli nalog smije samo u dozvoljeni reset tok. Postojeći domenski helper nije dovoljan dok ga stvarni guard ne pozove.
- Primijeniti §1.4.19 i vlasnički razdvojenu odluku D-022 na login/2FA putanje. Testirati brojač kroz stvarne rute, vrijeme, uspjeh lozinke i drugi faktor; ne zamijeniti account lockout email limiterom.
- Passkey prijava primjenjuje isti role-based TOTP gate kao password prijava prije sesije. Čuvati anti-replay challenge/counter provjere, ali ne tretirati njihov prolaz kao dokaz MFA gate-a.
- `changeMembership()` ažurira članstvo, opoziva sve sesije korisnika prema §1.2.11 i piše audit u istoj transakciji. RLS-safe put mora poštovati model više firmi i D-021. Test poziva servis/rutu, ne ručni SQL; rollback čuva sve dijelove atomarno.
- Povezati postojeće session/admin API-je u korisnički detalj. Vratiti samo neosjetljiv uređaj, `ip_hash` i pouzdan `last_seen_at`; heartbeat ne smije praviti upis na svaki zahtjev bez prihvatljive frekvencije i tenant transakcije.

## 5. Audit, retencija i dostava

- Uvesti zatvorenu mapu `action → retention_class`, typed metadata i rekurzivnu tajni-detekciju. `writeAudit()` ostaje u istoj transakciji kao poslovna promjena; čitanje obračuna i osjetljivog priloga piše ACCESS bez sadržaja ili tajne.
- Audit purge je idempotentan po firmi/klasi/rasponu i bilježi samo agregatni dokaz prema D-019. Razdvojiti simulaciju od destruktivnog apply; nijedno fizičko brisanje ne pokretati iz ovog dizajna.
- M1 emituje pozivnica/reset događaj; shared outbox, status, dostava i retry ostaju M12 površina po D-008. Dodati self-service reset request iz speca 01, generičan odgovor i hash-only jednokratni token. Ne napraviti M1 outbox.
- Shared worker obavještenja, njihov status i retry UI su granica M12; vidi [00-VEZE.md](../00-VEZE.md). M1 testira samo da njegov događaj/intent nastaje bez curenja tokena.

## 6. Postavke i upravljačka matrica

Dodati odobrena currency/locale/timezone polja u contracts, DB allowlist, route i ekran; korisnički `locale/timezone` nasljeđuje firmni default gdje spec nalaže. Svaka izmjena prolazi RBAC i audit. Ne uvoditi konfigurabilne permission grants: jedna `PERMISSIONS` tabela i postojeći server guard ostaju izvor autorizacije.

U `PERMISSION_INFO` dodati osjetljivi atribut iz speca §1.7.32 i prikazati ga u read-only matrici. Povezati postojeći admin session/2FA API u korisnički detalj bez skrivanja server-side grešaka UI-jem. Novi vizuelni obrazac ide u plan kao `UI-ODOBRENJE`; koristiti postojeći `/katalog` i komponente.

## 7. Prihvatni dokazi nakon odobrenog koda

- DB/ACL/RLS: zaseban platform preflight; ciljni principal ne čita poslovne tabele, company seed radi, tenant transakcije ne prelaze firmu.
- API/servis: testirati platform login bez session prije faktora; tenant passkey TOTP gate; password expiry i lockout; membership change + sesije + audit atomarno; onboarding contract i slug race.
- Audit/obavijesti: metadata secret scan, read ACCESS eventi, klasni purge dry-run/apply idempotency i M1→M12 event handoff.
- UI: onboarding svih koraka, session detail, locale defaults i osjetljive oznake; pristup se provjerava kroz rute, ne samo skriveno dugme.

Ovi kriteriji su budući testni oracli, ne rezultat izvršenja. Kod počinje samo nakon fraze **`KREĆEMO U KODIRANJE: 1`**.
