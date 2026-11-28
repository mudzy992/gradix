# Modul 1 — Firma, korisnici, role i audit: audit

**Snimak:** 2026-11-27 · **Pregledani kod:** `e7a37910a9c0a651d3d77a059592d755330b399c` · **Osnova:** [specifikacija 01](../../specs/01-firme-korisnici-role-audit.md), [RULES](../RULES.md).
**Status:** statički pregled web/API, domene, ugovora i migracija. Testovi, build, DB/RLS runtime, deploy i pilot nisu pokrenuti.
**Očuvanje:** raniji detalji i stara matrica su u [01-AUDIT-DODATAK.md](01-AUDIT-DODATAK.md). Težine slijede odluku D-003; ne predstavljaju runtime procjenu.

## Sažetak

Postoje tenant `withCompany()`/RLS putanje, RBAC, hashirani jednokratni pozivni/reset tokeni, serverski TOTP za obavezne tenant role, sesijski servis i audit writer. To je prisustvo koda, ne dokaz da je testiran ili pušten u runtime.

Glavni otvoreni tokovi su platform principal/MFA i onboarding ugovor, TOTP gate za passkey, prisilna rotacija lozinke, opoziv sesija nakon promjene članstva, audit lifecycle, delivery pozivnica/resetovanja i dio administrativnog UI-ja. Platformsku konfiguraciju i stvarni ACL nije moguće potvrditi statičkim pregledom.

## Nalazi

- **01-F001 | S1** — Platform servis otvara pool iz `DATABASE_ADMIN_URL`, a ne zasebnog least-privilege runtime principal-a iz D-006. [platform-service.ts:23–40](../../../apps/web/src/server/platform-service.ts#L23) pokazuje izvor konekcije; prisutnost i ACL u deployu nisu provjereni. **Prijedlog:** zaseban odobreni principal, RLS/grant matrica i preflight prije prihvatanja.

- **01-F002 | S1** — Onboarding ekran šalje `ownerFullName`, dok contract traži `ownerFirstName` i `ownerLastName`; route zato odbija payload.
  Čak i uz ispravan ulaz, odgovor `{company, invitationLink}` ne odgovara UI tipu `{company, owner, inviteLink, seededCategories}`.
  [client](../../../apps/web/src/app/platform/firme/nova/onboarding-client.tsx#L65), [contract](../../../packages/contracts/src/schemas.ts#L2655), [route](../../../apps/web/src/app/api/platform/companies/route.ts#L29), [service](../../../apps/web/src/server/platform-service.ts#L178).

- **01-F003 | S1** — Platform login ne čita `totp_enabled`: nakon same lozinke upisuje `platform_sessions` i vraća cookie, suprotno D-005. [platform-service.ts:54–93](../../../apps/web/src/server/platform-service.ts#L54), [login route:19–36](../../../apps/web/src/app/api/platform/login/route.ts#L19), [migration:95–113](../../../packages/db/migrations/20261124110000_f1_2_access_security/migration.sql#L95). Nije pronađen platform TOTP lifecycle u pregledanom web kodu.

- **01-F004 | S1** — Tenant passkey login učitava role, ali ne učitava TOTP stanje niti zove `twoFactorGate()` prije sesije; to ne provodi vlasnički zahtjev D-004. [passkey-service.ts:31–68](../../../apps/web/src/server/passkey-service.ts#L31), [auth-service.ts:93–110](../../../apps/web/src/server/auth-service.ts#L93). Postojeći passkey test očekuje standardnu sesiju, ali nije izvršen: [passkeys.integration.test.ts:99–105](../../../apps/web/src/server/passkeys.integration.test.ts#L99).

- **01-F005 | S2** — `password_expires_at` se postavlja i učitava pri login lookup-u, ali centralni `login()` ga ne provjerava; `isPasswordExpired()` postoji u domenskom sloju bez pronađenog auth pozivaoca.
  [auth-lookup.ts:62–72](../../../apps/web/src/server/auth-lookup.ts#L62), [auth-service.ts:52–110](../../../apps/web/src/server/auth-service.ts#L52), [access-service.ts:447–455](../../../apps/web/src/server/access-service.ts#L447), [password-policy.ts:130–147](../../../packages/domain/src/password-policy.ts#L130). Prijedlog: centralna kapija koja dopušta samo promjenu lozinke.

- **01-F006 | S2** — `changeMembership()` mijenja role/opseg i piše audit u jednoj firmnoj transakciji, ali ne opoziva ciljane sesije kako traži §1.2.11. [rbac-service.ts:130–205](../../../apps/web/src/server/rbac-service.ts#L130); postojeći F1 test ručno izvodi SQL, ne poziva ovaj servis: [f1-access.integration.test.ts:365–392](../../../apps/web/src/server/f1-access.integration.test.ts#L365).

- **01-F007 | S2** — Tenant lockout nije isti kao §1.4.19: `failed_login_count` se ne veže za rolling 15 minuta, a uspješna lozinka ga briše prije TOTP koraka. Zasebni email limiter je 5 pokušaja/konfigurabilni prozor (default 60 s), nije zamjena za nalogom vezanih 10/15. [auth-service.ts:66–85, 232–247](../../../apps/web/src/server/auth-service.ts#L66), [rate-limit.ts:15–60](../../../apps/web/src/server/rate-limit.ts#L15), [config.ts:15–16](../../../apps/web/src/server/config.ts#L15).

- **01-F008 | S2** — Support grant upisuje rok/razlog i tenant audit, ali `activeSupportAccess()` nema pronađenog pozivaoca; stvarni scoped data-plane i banner nisu potvrđeni u web kodu. [platform-service.ts:353–405](../../../apps/web/src/server/platform-service.ts#L353), [route](../../../apps/web/src/app/api/platform/companies/[id]/support-access/route.ts#L8). Prijedlog: deny-by-default kontekst, istek i vidljiv audit/banner prema D-009.

- **01-F009 | S2** — Audit katalog sadrži `payroll.viewed` i `attachment.sensitive_viewed`, ali pisci nisu pronađeni; cleanup obrađuje samo sesije, login attempts i tokene, ne audit retenciju.
  [audit.ts:113–116](../../../apps/web/src/server/audit.ts#L113), [retention-cleanup.ts:31–69](../../../apps/web/scripts/retention-cleanup.ts#L31). `writeAudit()` prihvata slobodan metadata objekt i provjerava samo ključeve prvog nivoa: [audit.ts:537–569](../../../apps/web/src/server/audit.ts#L537). Retencija prati D-019; nema izvršenog purge-a.

- **01-F010 | S2** — Pozivnica i admin reset vraćaju link da ga operator ručno pošalje; javni self-service reset zahtjev i M1 poziv `notify()` nisu pronađeni. [invitation route](../../../apps/web/src/app/api/users/invitations/route.ts#L23), [reset route](../../../apps/web/src/app/api/users/[id]/reset-password/route.ts#L1), [users-client.tsx:104–130](../../../apps/web/src/app/ured/korisnici/users-client.tsx#L104). M1/M12 podjela je D-008; ne uvoditi drugi outbox.

- **01-F011 | S2** — Admin session API postoji, ali korisnički ekran ga ne poziva; `SessionRow` vraća `deviceHash`, ne `ip_hash`, a `last_seen_at` se postavlja pri login/refresh, ne pri običnom zahtjevu.
  [session-service.ts:19–69, 146–172](../../../apps/web/src/server/session-service.ts#L19), [users-client.tsx](../../../apps/web/src/app/ured/korisnici/users-client.tsx#L175), [admin route](../../../apps/web/src/app/api/users/[id]/sessions/route.ts#L10), [auth-service.ts:180–200](../../../apps/web/src/server/auth-service.ts#L180).

- **01-F012 | S2** — Specifikacijski currency/locale/timezone se vraćaju u company response, ali nisu u `CompanySettingsPatch`; pregledani UI nema uređivanje tih firmnih vrijednosti ni korisničkih `locale/timezone`. Migracija dodaje `users.timezone`, ne `users.locale`.
  [patch contract](../../../packages/contracts/src/schemas.ts#L2512), [allowlist](../../../apps/web/src/server/company-service.ts#L17), [postavke](../../../apps/web/src/app/ured/postavke/postavke-client.tsx#L66), [migration](../../../packages/db/migrations/20261124110000_f1_2_access_security/migration.sql#L22). Obim ostaje D-020.

- **01-F013 | S2** — Role matrix prikazuje naziv/opis i ✓, ali nema osjetljivog atributa za prava iz §1.7.32. `PERMISSION_INFO` nema taj atribut, a UI ga ne crta; nalaz ne tvrdi da server-side autorizacija popušta. [permissions.ts:361–386](../../../apps/web/src/server/permissions.ts#L361), [rbac-service.ts:26–60](../../../apps/web/src/server/rbac-service.ts#L26), [roles-client.tsx:64–110](../../../apps/web/src/app/ured/role/roles-client.tsx#L64).

## Granice dokaza

D-003 određuje vlasnički potvrđene težine; D-004–D-022 su odluke, ne dokaz isporuke. Matriks navodi testne blokove; `COVERED` znači da blok postoji u repou, ne da je izvršen ili prošao. Nije provjeren produkcijski ACL, RLS, pilot ni stvarni operator workflow.
