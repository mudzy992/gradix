# Modul 1 — arhivirani nalazi i dokazi (M1 R6)

Ovaj dodatak čuva prethodni detaljni audit i njegovu staru matricu. Novi sažetak i matrica u važećem formatu nalaze se u glavnim dokumentima.

## Prethodni puni 01-AUDIT.md

# Modul 1 — Firma, korisnici, role i audit: audit

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **Pregledani kodni commit:** `e7a37910a9c0a651d3d77a059592d755330b399c`

**Status:** S1 F1-01/F1-02/F1-03b/F1-04c ostaju otvoreni; vlasničke težine, platform TOTP lifecycle smjer, ACL threat boundary, purge i lokalizacija zabilježeni su. Statički inventar je urađen; platform TOTP schema/API, lockout-state/wrapper SQL, audit read i tačni grants/RLS/preflight ostaju otvoreni. Vlasnik je novu tenant §1.4.19 lockout razliku ocijenio S2. Nema runtime/pilot verifikacije.

## Sažetak i granice dokaza

Izvorni kod sadrži značajan dio temelja Modula 1: `withCompany()` u `v2/apps/web/src/server/tenant-context.ts` uz PostgreSQL RLS i ACL u `v2/packages/db/preflight-checks/privilege-matrix.tsv`, prijavu i rotaciju sesija, RBAC, audit UI, TOTP i passkeys. To je **prisustvo koda**, ne dokaz izvršenih testova ili rada u deployu. Ovaj statički prolaz ne daje potvrdu sigurnosti ni ocjenu ozbiljnosti.

G0 je potvrđen. Pregledani su zaključana [specifikacija 01](../../specs/01-firme-korisnici-role-audit.md), ADR 0003/0005/0007/0013/0017, relevantni API/UI, servisi, migracije, ACL, testni ankeri i `identity.json`. U ovoj sesiji nisu pokretani testovi, typecheck, lint, build, DB preflight, deploy ni pilot. Kvalitetni registar ima 13 zapisa `COVERED`, od kojih se dio odnosi na R4; to su deklaracije registra, ne svježi rezultati.

Vlasnik je potvrdio mapu: S1 za F1-01/F1-02/F1-04c; S2 za F1-03a, F1-04a–b, F1-05–F1-07, F1-08 postavke i F1-09; S3 za raspored taba u F1-08. Posljedice u deployu ostaju neprovjerene.

## Kandidati za nalaz

### F1-01 · Platform runtime DB veza i granica privilegija · statički dokaz jak

`v2/apps/web/src/server/platform-service.ts#getPlatformPool()` traži `DATABASE_ADMIN_URL` za login i sve platform operacije. `v2/infra/docker/entrypoint-web.sh` tu varijablu uklanja prije `exec node`; `v2/infra/coolify/docker-compose.yml` je navodi kao opcionalnu, iako je potrebna za migracije kad su uključene. U web procesu pokrenutom tim entrypointom platform login, lista firmi, onboarding, suspend/activate i support endpointi zato nemaju potrebnu konekciju. Ovo je nalaz o putanji
  koda/deploy konfiguraciji, ne rezultat probe produkcije.

Ne preporučuje se „popravka“ ostavljanjem migratorske/vlasničke `DATABASE_ADMIN_URL` u Node procesu: to bi poništilo granicu iz ADR 0013 i suprotstavilo se ACL-u za `platform_users`/`platform_sessions` iz `v2/packages/db/preflight-checks/privilege-matrix.tsv` i `v2/packages/db/bootstrap/grants.sql`, gdje `gradix_app` nema te pristupe. Vlasnik je potvrdio zasebnu runtime rolu; tačan ACL, RLS politika i zasebni runtime preflight još nisu definisani.

#### Statički inventar SQL površine platform-servisa (nije grant odobrenje)

Pregled `v2/apps/web/src/server/platform-service.ts` upita daje sljedeći trenutni minimum operacija po tabeli. Ovo je inventar koda na baselineu, ne konačan ACL: stvarne column grants, RLS pravila i preflight treba provjeriti kao zasebnu granicu.

| Tabela | Trenutne platform-operacije pronađene u kodu |
|---|---|
| `platform_users` | `platformLogin()` čita `id/email/password_hash/display_name/is_active`; uspješan login ažurira `last_login_at`. Nije pronađen app put za kreiranje/brisanje operatora. |
| `platform_sessions` | `platformLogin()` upisuje sesiju; `authenticatePlatform()` je čita; `platformLogout()` ažurira `revoked_at`. Nema hard-delete puta. |
| `companies` | `listCompanies()`/slug lookup čitaju redove; `onboardCompany()` radi INSERT i UPDATE podataka/`seeded_at`; `setCompanyActive()` ažurira `is_active/updated_at`. Brisanje nije predviđeno. |
| `memberships`, `users` | `listCompanies()` računa aktivna članstva i zadnju prijavu; `onboardCompany()` traži postojećeg vlasnika po emailu i eventualno INSERT-a OWNER članstvo. Za `users` nema platform UPDATE-a. |
| `equipment_categories` | `onboardCompany()` broji seed kategorije za novoformiranu firmu; ne nalazi druge platform radnje nad tom tenant tabelom. |
| `invitations` | `onboardCompany()` INSERT-a jednokratnu OWNER pozivnicu za novog identiteta; nema platform čitanja/izmjene nakon upisa. |
| `audit_events` | `onboardCompany()`, `setCompanyActive()` i `grantSupportAccess()` samo INSERT-aju `platform.company_created`, `platform.company_activated`, `platform.company_suspended` i `platform.support_access_granted`; nema platform SELECT/UPDATE/DELETE. |
| `platform_support_sessions` | `grantSupportAccess()` INSERT-a grant; `activeSupportAccess()` radi SELECT, ali pretraga nije našla nijednog pozivaoca. Taj helper ne opravdava globalni SELECT platform role: firmni banner treba čitati kroz tenant RLS putanju. |

Nisu pronađeni platform upiti prema proizvoljnim operativnim poslovnim tabelama; jedini tenant seed lookup je brojanje `equipment_categories`. Nisu pronađene direktne sequence potrebe, niti platform korisničko provisioniranje iz web koda (osim fixture/test upisa). To ne dokazuje kako su operatori ručno provisionirani.

RLS je dodatni blocker koji se ne rješava samo GRANT-ovima: `platform_users` nema pronađenu RLS politiku; `platform_sessions` je FORCE RLS bez politike; `platform_support_sessions` ima samo tenant SELECT politiku; `memberships`, `invitations`, `equipment_categories` i `audit_events` imaju tenant pravila; `companies/users` imaju pre-login/tenant politike koje ne daju novi platform kontekst. Zato obična nova rola bez RLS zaobilaženja neće raditi s trenutnim SQL-om samo zato što dobije
  tabelne privilegije. Dizajn mora dati eksplicitne, ograničene platform politike/kontekst i zaseban preflight, a ne dodijeliti široki poslovni ACL. `privilege-matrix.tsv` i trenutni preflight opisuju `gradix_app`, ne novu platform rolu.

Dodatna neprovjerena zavisnost za odobreni NOBYPASSRLS smjer: `companies_seed_equipment_categories` u `v2/packages/db/migrations/20261108160000_r2a_radnici_masine/migration.sql` je `SECURITY DEFINER` trigger i poziva seed INSERT u `equipment_categories`, koja ima FORCE RLS; funkcija ne postavlja `app.company_id`. Funkcija se izvršava kao njen vlasnik: ako vlasnik nema `BYPASSRLS`, tenant politika bez konteksta može odbiti trigger INSERT; ako radi zbog vlasničkog `BYPASSRLS` atributa,
  to je privilegijska zavisnost koju treba izričito evidentirati. Migracioni kod ne dokazuje atribute function ownera; create+seed treba provjeriti pod ciljanom runtime konfiguracijom prije ACL prihvatanja.

`platformPool()` u `platform-service.ts` trenutno čita `DATABASE_ADMIN_URL`; `entrypoint-web.sh` briše tu varijablu prije `exec node`, iako je može koristiti za migracije. Dakle trenutni poziv platform servisa iz web runtime-a nema predviđenu konekciju; stvarno okruženje nije testirano. ADR 0013 navodi da platform tokova tada nije bilo; sadašnji kod je kasniji dodatak i ne mijenja osnovno pravilo da `gradix_app` ne dobija platform ACL. I obrazloženje reda `platform_users` u
  `privilege-matrix.tsv` još kaže da nema trenutnog web puta; taj tekst je zastario, iako `needed = -` za `gradix_app` i dalje odgovara granici. Ažurirati obrazloženje tek uz zaseban, odobreni platform ACL/preflight rad.

### F1-02 · Onboarding API i ekran nisu usklađeni · statički dokaz jak

`v2/apps/web/src/app/platform/firme/nova/onboarding-client.tsx` šalje `ownerFullName`, dok `PlatformCompanyCreateInput` u `v2/packages/contracts/src/schemas.ts` zahtijeva `ownerFirstName` i `ownerLastName`; ruta `v2/apps/web/src/app/api/platform/companies/route.ts` vraća validacijsku grešku prije servisa. Ako bi se samo ulaz uskladio, odgovor i dalje ne odgovara klijentskom tipu: ruta vraća `{ company, invitationLink }`, a ekran očekuje
  `{ company, owner, inviteLink, seededCategories }` i čita `created.owner.mode`. Server u `company` stavlja `seededCategories`, ne na vrh odgovora.

Dodatno, ekran ima tri koraka naspram pet u §1.10/§4.2. Nema izbora PDV/adrese/valute/zone/radnog početka ni zadanih šifarnika; šalje `email`, `phone`, `note` koje ugovor ne prima, a servis ih ne upisuje. `v2/apps/web/src/server/platform-service.ts` inicijalizira samo kategorije mehanizacije kroz trigger; tipovi obaveza i jedinice nisu dio onboarding transakcije. `v2/apps/web/src/server/f1-access.integration.test.ts` pokriva servisnu transakciju, ne ovaj API–klijent tok.

### F1-03 · Platform MFA i support pristup nisu dovršeni kao operativni tokovi

Vlasnik je 2026-11-27 potvrdio obavezni TOTP za sve platform operatore i F1-03b S1; dodatak je unesen u spec 01 §1.8. Migracija `v2/packages/db/migrations/20261124110000_f1_2_access_security/migration.sql` dodaje samo `platform_users.totp_enabled` (default `false`). `platformLogin()` u `v2/apps/web/src/server/platform-service.ts` provjerava lozinku i odmah izdaje osmosatnu sesiju; ne čita taj flag niti traži kod. Secret, enrollment, pre-auth i recovery tok nisu pronađeni;
  `platformAuthSecret()` vraća neiskorišteni `AUTH_SECRET`. Nije pronađen platform login/TOTP test; `f1-access.integration.test.ts` pokriva onboarding/support, ne login. To su statički nalazi, ne runtime dokaz.

`grantSupportAccess()` u `v2/apps/web/src/server/platform-service.ts` upisuje razlog i rok i poziva se iz `v2/apps/web/src/app/api/platform/companies/[id]/support-access/route.ts`; `activeSupportAccess()` čita važeći zapis, ali nema pronađenog pozivaoca. Nije pronađen scoped support kontekst koji koristi grant za pristup podacima niti firmni banner koji prikazuje aktivan pristup. Evidentiran grant zato nije dokaz da je operativni support data-plane isporučen.

### F1-04 · Auth i sesijski zahtjevi odstupaju od stvarnog servisnog toka · statički dokaz jak

- **Rotacija nakon 180 dana:** migracija `v2/packages/db/migrations/20261124110000_f1_2_access_security/migration.sql` i `v2/apps/web/src/server/access-service.ts` upisuju `password_expires_at`; domena `v2/packages/domain/src/password-policy.ts#isPasswordExpired()` postoji. Pretraga pozivatelja nije našla primjenu te funkcije u prijavi ili `authenticate()`; `v2/apps/web/src/server/auth-lookup.ts` čita datum, ali `login()` u `v2/apps/web/src/server/auth-service.ts` ga ne koristi.
  `v2/apps/web/src/server/f1-access.integration.test.ts` potvrđuje datum, ne odbijanje pristupa/traženje promjene. Uredske role tako nemaju potvrđenu prisilnu rotaciju iz §1.4.20.
- **Promjena role/opsega:** `changeMembership()` u `v2/apps/web/src/server/rbac-service.ts` ažurira članstvo i audit, ali ne opoziva sesije kako traži §1.2.11. `authenticate()` u `v2/apps/web/src/server/tenant-context.ts` ponovo čita članstvo/role po zahtjevu, pa to ublažava zastarjela prava; ipak sesija ostaje aktivna. Anker u `v2/apps/web/src/server/f1-access.integration.test.ts` ručno radi SQL izmjenu i opoziv, ne poziva servis/rutu.
- **TOTP na passkey prijavi (vlasnička politika 2026-11-27):** `passkeyLogin()` u `v2/apps/web/src/server/passkey-service.ts` izdaje sesiju bez `twoFactorGate()`. `passkeys.integration.test.ts` seed-a `pk-user` kao OWNER s `totp_enabled=true`, a login test bez koda očekuje HTTP 200 i ACCESS cookie. To je testni izvor, neizvršen u ovoj sesiji, i kodira očekivanje suprotno odluci vlasnika da passkey nije zamjena za TOTP.
- **Tenant rate-limit/lockout, spec §1.4.19 — S2 potvrđen 2026-11-27:** `v2/apps/web/src/server/rate-limit.ts` HMAC-normalizuje email; `login_attempts` (`v2/packages/db/migrations/20261108090000_r1a_pristup/migration.sql`) čuva samo `email_hash/ip_hash/at`, a `AUTH_LOGIN_LIMIT/WINDOW_MS` u `v2/apps/web/src/server/config.ts` su env-podesivi (default 5/60 s). `v2/apps/web/src/app/api/auth/login/route.ts` čisti taj brojač nakon ispravne lozinke/`AUTH_2FA_REQUIRED`.
  `v2/apps/web/src/server/auth-service.ts:recordFailure` broji do 10 i postavlja 15-min `locked_until`, ali bez vremena pokušaja; uspješna lozinka resetuje broj prije TOTP-a. `v2/apps/web/src/app/api/auth/2fa/login/route.ts` broji TOTP/recovery greške, ali sljedeća ispravna lozinka opet briše zbir. Ovo nije rolling 10/15 preko faktora; nakon isteka locka naredna pogrešna lozinka može ga odmah obnoviti. `v2/packages/db/bootstrap/grants.sql` daje generic helper EXECUTE samo `gradix_app`,
  ne `gradix_platform`. Lockout anker u `f1-access.integration.test.ts` ručno postavlja count/`locked_until`, ne provjerava `recordFailure` ili vremenski prozor. Statički nalaz, nije runtime-provjeren; S2 popravka planirana odvojeno od platform politike.

### F1-05 · Retencija i dio audit čitanja nisu povezani u izvršiv lifecycle · statički dokaz jak

`audit_events` ima klase retencije i indeks. `v2/apps/web/scripts/retention-cleanup.ts` je ručna dry-run/`--primijeni` naredba koja dira samo `sessions`, `login_attempts`, `invitations`, `password_resets`; nije pronađen audit purge/arhivski posao ni poziv `audit.retention_purged`. Katalog akcija u `v2/apps/web/src/server/audit.ts` sadrži `payroll.viewed` i `attachment.sensitive_viewed`, ali nisu pronađeni njihovi pisci. Nasuprot tome, `worker.sensitive_viewed` ima pisce u
  `v2/apps/web/src/server/worker-service.ts` i klasu `ACCESS`.

`writeAudit()` u `v2/apps/web/src/server/audit.ts` prima slobodan `Record<string, unknown>`, podrazumijeva `STANDARD` i provjerava tajne samo među ključevima prvog nivoa; schema `{before, after, changed}` nije provedena. Primjer `changeMembership()` iz `v2/apps/web/src/server/rbac-service.ts` koristi `from`/`to`. Test koji provjerava oblik u `v2/apps/web/src/server/f1-access.integration.test.ts` direktno umeće JSON u bazu, ne dokazuje da helper odbija odstupanje. Potrebna je
  klasifikacija po akciji i odluka o arhiviranju/brisanjima uz očuvanje append-only zahtjeva.

### F1-06 · Pozivnica, zaboravljena lozinka i administratorski red obavještenja · djelimično

Pozivnica i reset su jednokratni linkovi koji se vrate pozivaocu, ali `users-client.tsx` izričito kaže da pozivaoc kopira i sam šalje link; ne vidi se poziv `notify()` iz pozivnice/onboardinga. Postoji samo potrošnja `/api/password-resets/{token}` i administratorsko izdavanje reset linka; login upućuje korisnika administratoru, bez javnog zahtjeva za vlastiti reset. To odstupa od §1.3.14/16. Inbox i worker dostave postoje, ali `notifications.manage` nema pronađenu rutu/UI za outbox,
  neuspjehe i retry kako traži §1.11/§3.7. Vlasništvo nad outboxom je zajedničko s Modulom 12 i treba ga razgraničiti.

### F1-07 · Sesije i korisničko upravljanje: API više je pokriven od UI-ja

Vlastite sesije, opoziv i „odjavi sve ostale“ postoje. Admin API za pregled/opoziv sesije i reset 2FA postoji, ali `users-client.tsx` u `v2/apps/web/src/app/ured/korisnici/users-client.tsx` ne poziva te rute niti prikazuje sesije/2FA status/reset u korisničkom detalju iz §4.4. `SessionRow` u `v2/apps/web/src/server/session-service.ts` i ekran ne vraćaju/prikazuju sačuvani `ip_hash`. `last_seen_at` se inicijalizira u `v2/apps/web/src/server/auth-service.ts` i čita u session serviceu;
  pretraženi kod ga ne osvježava na aktivnom zahtjevu, pa „Zadnja aktivnost“ može biti vrijeme prijave, ne posljednja aktivnost.

### F1-08 · Lične i firmine postavke imaju odstupanja od specifikacije

Spec §1.2.12 traži korisnički `locale` i `timezone`, naslijeđene od firme i promjenjive. Migracija `v2/packages/db/migrations/20261124110000_f1_2_access_security/migration.sql` dodaje `users.timezone`, ali ne `users.locale`; `/api/me` vraća ime/email/role, a profil pod `v2/apps/web/src/app/ured/profil` nema uređivanje tih preferencija. `v2/apps/web/src/server/company-service.ts` firmni PATCH allowlist i UI pod `v2/apps/web/src/app/ured/postavke` ne izlažu `currency`, `timezone` ili
  `locale`, iako ih spec §1.1/§4 stavlja u postavke rada; početna firma dobija ugovorne defaulte. UI ima „Sigurnost i 2FA“ umjesto specifikacijskog taba „Dokumenti“, dok je zaglavlje izvoza u „Podaci firme“.

### F1-09 · Matrica ne označava osjetljiva prava

`PERMISSION_INFO` u `v2/apps/web/src/server/permissions.ts`, `roleMatrix()` u `v2/apps/web/src/server/rbac-service.ts` i `roles-client.tsx` u `v2/apps/web/src/app/ured/role/roles-client.tsx` prikazuju ključ/naziv/opis i pripadnost roli, bez osjetljivog atributa ili oznake. To propušta eksplicitni zahtjev §1.7.32 za `payroll.*`, `users.manage` i `audit.view`; nije utvrđeno da sama autorizacija zbog toga popušta.

## Vlasnička trijaža — potvrđeno i otvoreno

Vlasnik je 2026-11-27 potvrdio S1/S2/S3 mapu, uključujući S1 za F1-03b, tenant TOTP, obavezni platform TOTP, zaseban runtime principal bez `BYPASSRLS`/vlasništva/`CREATE`, podjelu outboxa, purge sign-off i lokalizaciju po specu 01; novu tenant §1.4.19 razliku ocijenio je S2. Purge sign-off je vlasnička potvrda; prateći pravni/računovodstveni dokument nije nezavisno pregledan. Klasifikacija se zasniva na statičkim dokazima; nema runtime/pilot potvrde ni osnova za S0. S1 blokira
  prihvatanje Modula 1 dok se ne zatvori; S2 se planira, a S3 ide u `ODLOŽENO`.

| Stavka | Preporuka | Obrazloženje i predloženo postupanje |
|---|---|---|
| F1-01 — platform runtime veza | **S1** | Platform login, onboarding i upravljanje firmama ovise o vezi koju web entrypoint uklanja. Zatvoriti prije prihvatanja Modula 1; runtime potvrdu uraditi tek na odobrenom okruženju i bez migratorske veze u Node procesu. |
| F1-02 — onboarding ugovor | **S1** | Trenutni UI zahtjev pada na validaciji, a odgovor se ne poklapa s klijentskim oblikom. Zatvoriti API–UI ugovor i dodati e2e dokaz onboarding toka. |
| F1-03a — support data-plane | **S2** | Spec traži ograničen, obrazložen i firmi vidljiv pristup; trenutno je potvrđen zapis/grant, ne potrošač konteksta. Do zatvaranja ostati deny-by-default; ne stvarati tihi pristup podacima. |
| F1-03b — platform MFA | **S1 potvrđen 2026-11-27** | Vlasnik je odredio obavezni TOTP za sve platform operatore. `platformLogin()` ipak izdaje sesiju nakon same lozinke; secret/enrollment/recovery tok nije pronađen. Statički dokaz; nema runtime potvrde. |
| F1-04a — istek lozinke | **S2** | Zahtjev od 180 dana postoji, ali nije primijenjen u prijavi; nema dokaza o kompromitaciji. Ipak, zatvoriti eksplicitni sigurnosni zahtjev i testirati uredske/terenske role. |
| F1-04b — opoziv nakon promjene role | **S2** | Spec traži opoziv svih sesija. Ponovna provjera članstva po zahtjevu ublažava zastarjele dozvole, pa statički pregled ne pokazuje role-bypass; dodati atomski opoziv i servisni test. |
| F1-04c — TOTP gate u passkey prijavi | **S1 potvrđen 2026-11-27** | Vlasnik je potvrdio da passkey nije zamjena za TOTP i odredio S1. `passkeyLogin()` ipak izdaje sesiju bez `twoFactorGate()`; zatvoriti prije prihvatanja Modula 1. |
| §1.4.19 — tenant rate-limit/lockout | **S2 potvrđen 2026-11-27** | Counter nema rolling 15-min prozor i uspješna lozinka ga resetuje prije TOTP-a. Planirati korekciju/test nakon zasebne kodne kapije; ne miješati s platform politikom. |
| F1-05a — audit retencija/purge | **S2** | Brisanje/arhiviranje po rokovima nije izvršeno u workeru; rizik je lifecycle/usklađenost, ne potvrđen gubitak zapisa. Prije destruktivnog posla tražiti pravnu/računovodstvenu potvrdu. |
| F1-05b — audit osjetljivih čitanja | **S2** | Nedostaju pisci za navedene read akcije; to slabi trag pristupa, ali samo po sebi ne dokazuje neautorizovan pristup. Dodati ACCESS događaje i pokriti čitanje u testu. |
| F1-05c — metadata ugovor | **S2** | Helper prihvata slobodan oblik i plitko provjerava tajne; rizik je neujednačen/nepotpun audit, bez dokaza da je zapis izmijenjen. Uvesti tipizirani ugovor i rekurzivnu zaštitu. |
| F1-06 — pozivnice/reset/outbox | **S2** | Ručno kopiranje linka i administratorski reset su workaroundi; self-service i pouzdana dostava iz specifikacije nedostaju. Razgraničiti emitovanje događaja Modula 1 od zajedničkog outboxa/retryja. |
| F1-07 — sesijski/admin UI | **S2** | API postoji, ali administrativni detalj i vjerodostojan `last_seen_at`/IP prikaz nisu dovršeni; ne utvrđuje se zaobilaženje autorizacije. Povezati postojeće API-je i testirati prikaz/opoziv. |
| F1-08 — postavke | **S2** za locale/timezone/currency; **S3** za raspored taba | Nedostaju specifikacijske postavke; drugačiji raspored „Dokumenti“ je UI nedosljednost bez utvrđenog gubitka funkcije. Funkcionalna polja planirati, raspored taba može biti `ODLOŽENO`. |
| F1-09 — oznake osjetljivih prava | **S2** | UI ne ističe osjetljiva prava kako specifikacija traži; pregled nije našao popuštanje server-side autorizacije. Dodati metapodatak/oznaku i test matrice. |

## Vlasničke odluke zabilježene

- **Težine:** potvrđeni su S1 za F1-01/F1-02/F1-03b/F1-04c; S2 za F1-03a, F1-04a–b, F1-05–F1-07, F1-08 postavke, F1-09 i novu §1.4.19 lockout razliku; S3 za položaj taba u F1-08.
- **Tenant MFA:** TOTP ostaje obavezan za OWNER/ADMIN/ACCOUNTANT; passkey nije zamjena. F1-04c je zato potvrđen kao S1.
- **Platform MFA:** vlasnik je odredio obavezni TOTP za sve platform operatore i potvrdio F1-03b kao S1; politika je unesena u spec 01 §1.8 dodatkom 2026-11-27, ali login još nije implementiran ni runtime-provjeren.
- **Platform TOTP lifecycle:** bootstrap 32B/hash-only/15 min/single-use uz re-issue opoziv; pre-auth 32B/hash-only/5-min cookie; 5/60 po operator/purpose i 10/15→fiksni 15-min lock, bez IP bucketa. Vlasnik je izabrao bez resetovanja rolling grešaka na uspjeh/produženja locka tokom blokade, 15-min operator-bound 32B/hash-only reset-request Strict cookie, 10 jednokratnih 5-5 kodova prikazanih jednom, svježu approver password+TOTP i dvoosobni OOB. Platform audit katalog i `ACCESS`/5 g.
  potvrđeni; tačna schema/API/wrapper/ACL-read još otvoreni. Stare sesije/kodovi se opozivaju, novi TOTP prije sesije; §1.5 + `AUTH_SECRET` AES-GCM.
- **Platform DB:** potvrđen je zaseban runtime principal bez superusera, `BYPASSRLS`, vlasništva i `CREATE`, s uskim grantovima, eksplicitnim RLS politikama i zasebnim preflightom. Vlasnik prihvata transaction-local GUC+RLS kao zaštitu od grešaka, ne kompromitovanog runtime-a. Tačne kolone/politike još nisu izvedene ni testirane; `DATABASE_ADMIN_URL` ne ostaje u web runtime-u.
- **Retencija:** vlasnik je potvrdio pravnu/računovodstvenu saglasnost po spec rokovima STANDARD 2 g., ACCESS 5 g., FINANCIAL 10 g. uz agregatni audit zapis. Dokument saglasnosti nije nezavisno pregledan; implementacija/purge nisu pokrenuti.
- **Lokalizacija:** bez širenja izvan spec 01 — firma `currency/timezone/locale`; korisnik `locale/timezone` s firmnim defaultima.
- **Podjela:** Modul 1 emituje invite/reset događaje i zadržava scoped, vidljiv support pristup; Modul 12 vodi outbox, dostavu i retry UI.

## Preostalo prije zatvaranja trijaže

1. S1 F1-01/F1-02/F1-03b/F1-04c ostaju otvoreni: runtime principal i onboarding ugovor još nisu ispravljeni; platform login i passkey putanja i dalje izdaju sesiju bez traženog MFA dokaza. Platform TOTP lifecycle-smjer je potvrđen, ali kod i runtime/pilot dokaz ne postoje.
2. Dovršiti tačne per-table/column grants, ograničene RLS politike i poseban preflight za odobreni non-BYPASSRLS principal; prijedlog nije primijenjen ni testiran.
3. Lifecycle, pre-auth/approval/OOB, 15-min reset/10 kodova, lockout semantika i platform audit `ACCESS`/5 g. su vlasnički izabrani; prije koda finalizovati secret/challenge/lockout schema, endpoint/wrapper i audit read/action ACL/test. Migracija sadrži samo `totp_enabled`; lifecycle endpointi nisu pronađeni.
4. Purge sign-off je vlasnik potvrdio po rokovima iz speca; destruktivni posao i dalje nije implementiran niti odobren kodom bez fraze kapije.
5. Višefirmski izbor ostaje `ODLOŽENO` prema MVP specifikaciji; „Modul 1 od 11“ naspram programa od 12 modula je dokumentacijsko pitanje, ne kodni blocker.
6. Tenant §1.4.19 lockout razlika je vlasnički ocijenjena S2; korigovati i testirati nakon zasebne kodne kapije. Nema runtime dokaza.

Prihvaćena težina ne odobrava implementaciju. Za svaki poslovni kod/migraciju/UI i dalje je potrebna fraza **`KREĆEMO U KODIRANJE: 1`**.

## Prethodna 04-MATRICA.md (format prije R6)

# Modul 1 — Firma, korisnici, role i audit: matrica pokrivenosti

**Snimak:** 2026-11-27 · **Pregledani kodni commit:** `e7a37910a9c0a651d3d77a059592d755330b399c` · **Status:** statička triangulacija, nije testni izvještaj.

## Oznake

- **Djelimično** — relevantan kod postoji, ali postoji odstupanje ili nedovršena veza.
- **Gap** — zahtjev nije pronađen u isporučenom UI/API/servisu ili ugovor nije usklađen.
- **Odluka** — politika/obim mora biti potvrđen prije ocjene.
- **Anker** znači samo postojeći testni fajl; nijedan ovdje naveden test nije pokrenut u ovom auditu.

| Spec | Pokrivenost u pregledanom kodu | Dokaz / razlika | Testni anker (nije pokrenut) |
|---|---|---|---|
| §1.1, 2.1 — firma/tenant | Djelimično | Firmni profil, RLS i `withCompany`; slug se ne mijenja. Valuta/zona/locale nisu dostupni kroz firmni PATCH/UI kako traži postavka; firmni TZ koristi se u više servisa. | `tenant.test.ts`, `f1-access.integration.test.ts`, `postavke-client.test.tsx` |
| §1.2 — korisnik/članstvo | Djelimično | Globalni users, članstvo, deaktivacija/OWNER zaštita i trenutni auth kontekst postoje. Promjena role/opsega ne opoziva sesije kroz `changeMembership`; korisnički locale nedostaje; više aktivnih članstava bira prvo. | `access.integration.test.ts`, `rbac.integration.test.ts`, `f1-access.integration.test.ts` |
| §1.3 — pozivnice/reset | Djelimično | Jednokratni hashirani tokeni i potrošnja postoje; admin dobija link za ručno slanje. Nema javnog zahtjeva za reset niti slanja/`BLOCKED_NO_PROVIDER` događaja iz pozivnice. | `access.integration.test.ts`; UI `users-client.test.tsx` |
| §1.4 — lozinke | Djelimično (tenant §1.4.19 razlika S2) | Argon2id, blacklist i istorija postoje. `login_attempts` je HMAC-email 5/60 rolling limiter (env-podesiv); `users.failed_login_count` zaključava na 10/15 min, ali nema prozor i resetuje se nakon uspješne lozinke prije TOTP-a — nije doslovno §1.4.19. `password_expires_at` se postavlja, ali `isPasswordExpired()` nema auth pozivaoca. Statički nalaz; lockout test ručno postavlja stanje i ne provjerava brojanje/prozor; testovi nisu pokrenuti. | `password-policy.test.ts`, `f1-access.integration.test.ts`, `access.integration.test.ts` |
| §1.5 / §1.8 — 2FA | Djelimično | Tenant TOTP i da passkey nije zamjena potvrđeni su; `passkeyLogin()` ipak izdaje sesiju bez TOTP gatea (F1-04c, S1). Izvor `passkeys.integration.test.ts` za OWNER s potvrđenim TOTP-om očekuje passkey sesiju bez koda; nije izvršen. Platform TOTP je vlasnički potvrđen i normirano unesen u §1.8 dodatkom 2026-11-27; `platformLogin()` ipak izdaje sesiju bez koda (F1-03b, S1). | `two-factor-lifecycle.integration.test.ts`, `two-factor-app-role.integration.test.ts`, `passkeys.integration.test.ts` — nisu pokrenuti |
| §1.6 — sesije | Djelimično | Refresh/rotacija, korisnički opoziv i admin API postoje. Admin rute nisu povezane u korisnički UI; `ip_hash` se ne vraća; `last_seen_at` se ne osvježava nakon prijave/rotacije; promjena role ne opoziva sesije. | `f1-access.integration.test.ts`, `access.integration.test.ts`, `passkeys.integration.test.ts` |
| §1.7 — matrica rola | Djelimično | `PERMISSIONS` je izvor za guard/meni/matricu; UI je read-only. Nedostaje eksplicitna oznaka osjetljivih prava iz §1.7.32. | `rbac.integration.test.ts`, `roles-client.test.tsx`, `nav.test.ts` |
| §1.8 — platforma/support | Gap/djelimično | Platform servisi/rute koriste `DATABASE_ADMIN_URL`, koji web entrypoint uklanja prije Node-a. Statički SQL inventar obuhvata 9 platform/registry tabela; odvojena role ACL/RLS matrica i preflight ne postoje. `platform_users` app-matrix rationale je zastario, `needed = -` za `gradix_app` ostaje ispravno, a RLS politika za `platform_users` nije pronađena. `platform_sessions` je FORCE RLS bez politike; support tabela ima tenant SELECT, ne platform putanju. Seed trigger `companies_seed_equipment_categories` upisuje u FORCE RLS bez `app.company_id`; function-owner ponašanje pod no-BYPASS rolom nije provjereno. Vlasnik je potvrdio obavezni operator TOTP i F1-03b S1, a politika je normativno unesena u §1.8 dodatkom 2026-11-27; `platformLogin()` ostaje password-only, a secret/enrollment/recovery tok nije pronađen. Support grant/audit postoji bez scoped data-plane i banner pozivaoca. | `f1-access.integration.test.ts` pokriva onboarding/support servisne ankere, ne platform login/TOTP; `nul-guard.integration.test.ts` nije MFA dokaz; testovi nisu pokrenuti |
| §1.9 — audit | Djelimično | Audit ACL je append-only za app, transakcijski writer i klase retencije postoje. Nema purge/archive posla za audit; nema pisaca za `payroll.viewed`/`attachment.sensitive_viewed`; worker osjetljivi profil ipak bilježi `worker.sensitive_viewed`. Metadata ugovor nije nametnut helperom. | `rbac.integration.test.ts`, `f1-access.integration.test.ts`, `retention.integration.test.ts` |
| §1.10 — onboarding | Gap end-to-end | UI zahtjev ne zadovoljava Zod input (ime vlasnika); uspješni response ne zadovoljava shape koji UI dereferencira; tri koraka umjesto pet i samo oprema se automatski seed-a. | `f1-access.integration.test.ts` testira servisnu transakciju, ne UI/API ugovor |
| §1.11 — obavještenja | Djelimično / presjek M12 | In-app inbox, dedupe i worker delivery postoje. `notifications.manage` nema pronađeni outbox/retry UI/API; pozivnice/reset nisu vezane u dostavu. Razgraničiti s Modulom 12. | `notification.integration.test.ts`, worker `jobs.test.ts`; nisu pokrenuti |
| §2, §3 — DB/API ugovori | Djelimično | Migracije/ACL/RLS i route schemas postoje. Platform runtime principal se sukobljava s entrypointom; onboarding input/output klijent–API drift je direktan. | `f1-access.integration.test.ts`, `contract.test.ts`, `privilege-matrix.tsv` (fajl nije rezultat izvršenja) |
| §4 — UI | Djelimično | Postavke, korisnici, role, audit, sesije i TOTP ekrani postoje. Fale onboarding koraci, admin detalji korisnika, sesijski IP/aktivnost; tab „Dokumenti“ nije zaseban tab. | `users-client.test.tsx`, `roles-client.test.tsx`, `postavke-client.test.tsx`, `sigurnost-tab.test.tsx`, `audit-client.test.tsx` |
| §5 — testna obaveza | Nije verifikovano u ovoj sesiji | Ankeri postoje. `identity.json` sadrži 13 `COVERED` zapisa, uključujući R4; to nije svježi prolaz niti dokaz deploya. | Server/UI/DB fajlovi navedeni iznad; svi **nisu pokrenuti** |

## Vodeći nalazi

- **Vlasnik potvrdio:** S1 za F1-01/F1-02/F1-03b/F1-04c; S2 za F1-03a, F1-04a–b, F1-05–F1-07, F1-08 postavke, F1-09 i §1.4.19; S3 za položaj taba u F1-08.
- **Otvoreno:** tačni platform table/column/function grants, operation-scoped RLS/preflight; fizička TOTP/challenge/lockout schema, wrapper SQL, endpoint/API i audit read/action ACL; runtime/no-BYPASS seed dokaz. Vlasničke politike su potvrđene, ali nisu SQL/API odobrenje.
- **Odluke potvrđene:** tenant/platform TOTP obavezni; bootstrap 32B/hash-only/15 min + re-issue opoziv; pre-auth 32B/hash-only/5-min Strict cookie. Platform 5/60 po operatoru/purpose + rolling 10/15→fiksni 15-min lock; uspjeh ne briše greške, blokirani pokušaji ga ne produžuju, IP hash bez IP bucketa; zaseban failure-ledger/`locked_until` + wrapper. Zahtjev za reset 15 min, 32B/hash-only Strict cookie; 10 jednokratnih 5-5 recovery kodova, hash-only/prikaz jednom; svježa lozinka+TOTP
  odobravaoca; dvoosobni OOB i offline zapis; platform audit katalog `ACCESS`/5 g. Tenant §1.4.19 mismatch je S2. GUC+RLS samo protiv grešaka; purge, lokalizacija i M1/M12 podjela.

Matrica pokazuje gdje kod postoji ili odstupa; ne predstavlja prolaz testova, deploy ni vlasnički prihvat.
