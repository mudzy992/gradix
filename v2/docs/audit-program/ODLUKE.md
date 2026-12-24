# ODLUKE — vlasničke odluke iz G0, M1 i M3

D-001 | 2026-11-27 | G | Kartica Pregleda i njen koncept sviđaju se vlasniku kao preferencija za kasniji audit; to nije odobrenje izmjene `/pregled`; mobilne preglede iz primjera zasad zanemariti.
D-002 | 2026-11-27 | G | Vlasnički nalog navodi F10 kao isporučenu na `pilot-ready`; ref/status/deploy nisu nezavisno potvrđeni.
D-003 | 2026-11-27 | M01 | Težine: S1 F1-01/F1-02/F1-03b/F1-04c; S2 F1-03a/F1-04a-b/F1-05–F1-07/F1-08 postavke/F1-09/§1.4.19; S3 položaj taba F1-08.
D-004 | 2026-11-27 | M01 | TOTP je obavezan za OWNER/ADMIN/ACCOUNTANT; passkey nije njegova zamjena.
D-005 | 2026-11-27 | M01 | TOTP je obavezan za sve platform operatore; platform sesija nastaje tek nakon valjane TOTP provjere.
D-006 | 2026-11-27 | M01 | Platform runtime koristi odvojen least-privilege principal bez SUPERUSER, BYPASSRLS, vlasništva ili CREATE; eksplicitni RLS/grants i poseban preflight. `DATABASE_ADMIN_URL` ostaje za migracije/seed, ne Node runtime.
D-007 | 2026-11-27 | M01 | Custom GUC + RLS štite od grešaka/nepažljivih upita, ne od kompromitovanog web procesa ili ukradenih runtime kredencijala; vlasnik prihvata tu granicu. (provjeriti)
D-008 | 2026-11-27 | M01 | Modul 1 emituje invite/reset događaje; Modul 12 vodi zajednički outbox, dostavu, status i administrativni retry UI. Ne praviti paralelni outbox u M1.
D-009 | 2026-11-27 | M01 | Support pristup mora biti stvaran, vremenski ograničen i najmanje privilegovan; firma vidi operatora, razlog i rok u auditu i banneru.
D-010 | 2026-11-27 | M01 | Platform bootstrap je out-of-band, kontrolisani provisioning: operator/purpose-bound opaque 32B token, 15 min, hash-only i single-use; re-issue opoziva prethodni token. (provjeriti)
D-011 | 2026-11-27 | M01 | Browser pre-auth je DB challenge: operator/`LOGIN_TOTP`-bound opaque 32B hash, single-use, 5 min; Secure HttpOnly SameSite=Strict cookie za `/api/platform/`, ne JSON. (provjeriti)
D-012 | 2026-11-27 | M01 | Platform limiter: 5 neuspjeha/operator/purpose/60 s; 10 faktora u rolling 15 min pokreće fiksni 15-min lock. IP se hashira bez IP bucketa; uspjeh ne briše greške; blokirani pokušaji ne provjeravaju, broje ni produžuju lock. (provjeriti)
D-013 | 2026-11-27 | M01 | Platform ima odvojen failure-ledger i per-operator `locked_until`; samo fiksni SECURITY DEFINER wrapperi/zatvoren purpose set dobiju EXECUTE, bez generičkog `login_attempt_*`, direktnog DML ili env override pragova. (provjeriti)
D-014 | 2026-11-27 | M01 | Recovery set: 10 jednokratnih kodova formata 5-5, prikazanih jednom; čuvaju se samo hashovi. (provjeriti)
D-015 | 2026-11-27 | M01 | Reset traži lozinku i jednokratni recovery kod; drugi aktivni MFA operator odobrava uz razlog i svježu vlastitu lozinku+TOTP. Opozvati stare sesije/kodove; novi TOTP prije sesije. Posljednji operator koristi dvoosobni offline break-glass, ne web. (provjeriti)
D-016 | 2026-11-27 | M01 | Platform reset-request token je operator-bound opaque 32B/hash-only, 15 min, u HttpOnly SameSite=Strict Secure cookieju. (provjeriti)
D-017 | 2026-11-27 | M01 | Platform koristi TOTP profil §1.5 (RFC 6238, 6 cifara, 30 s, ±1 korak); tajna je AES-256-GCM šifrirana ključem iz `AUTH_SECRET`, a rotacija ključa traži ponovno uparivanje. (provjeriti)
D-018 | 2026-11-27 | M01 | MFA audit je append-only `platform_audit_events`, ACCESS/5 g., bez tajni/tokena/OTP/emaila; onboarding/suspend/support ostaje tenant audit; offline break-glass ima dvoosobni zapis i sažetak po obnovi. (provjeriti)
D-019 | 2026-11-27 | M01 | Retencija: STANDARD 2 g., ACCESS 5 g., FINANCIAL 10 g.; agregatni purge trag bilježi klasu/broj/raspon bez obrisanog sadržaja. Vlasnik je potvrdio pravnu/računovodstvenu saglasnost. (provjeriti)
D-020 | 2026-11-27 | M01 | Lokalizacija ostaje u obimu speca 01: firma currency/timezone/locale; korisnik locale/timezone uz firmne defaulte.
D-021 | 2026-11-27 | M01 | Višefirmski login ostaje izvan MVP UI-ja.
D-022 | 2026-11-27 | M01 | Tenant lockout razlika u specu §1.4.19 ocijenjena je S2; tretira se odvojeno od platform 10/15 politike.
D-023 | 2026-11-27 | M03 | PROJECT_MANAGER sedmični pregled/odluka/zaključavanje ostaju u R3 assignment scopeu i kad je session `COMPANY`; firmni pregled pripada OWNER/ADMIN/ACCOUNTANT.
D-024 | 2026-11-27 | M03 | Zabraniti samopotvrdu i samoodobravanje u single/bulk confirm i sedmičnom APPROVE/REJECT.
D-025 | 2026-11-27 | M03 | Single/bulk confirm traže `workdays.status=SUBMITTED` i iste week-status/OPEN conflict/OPEN segment gateove; uspješan confirm i projektni trošak su atomski.
D-026 | 2026-11-27 | M03 | Sync `workday` i `work_entry`: `LOCKED` se odbija, `WEEK_APPROVED` daje conflict; OPEN conflict dopušta DRAFT→SUBMITTED, ali blokira kasniji confirm/booking. Sync nije approval i ne knjiži trošak.
D-027 | 2026-11-27 | M03 | Live timer van ±5 min se odbija; offline `startedAt` je event time, `deviceSentAt` služi samo skew review flagu; ručni historijski unos ide kroz `workdays.revise`+audit. UTC instant/offset se čuvaju.
D-028 | 2026-11-27 | M03 | Izabrani projekat bez važeće dodjele ostaje dozvoljen uz `assignment_warning` na dan/segment i vidljiv uredski warning; bez izabranog projekta sistem ga ne pogađa. TIMER/SYNC dijele kriterij.
D-029 | 2026-11-27 | M03 | Server-authoritative `reviewed_snapshot`; svaki radnik-dan traži eksplicitnu dispoziciju, i prazan/nepostojeći workday nije razrješenje. Digest mismatch → 409 REVIEW_STALE bez side-effecta; REJECT/re-review/APPROVE čuvaju append-only dokaz.
D-030 | 2026-11-27 | M03 | `LOCKED` sedmica ne smije sadržavati `SUBMITTED` dan; zaključavanje čeka da svaki dan bude potvrđen ili eksplicitno razriješen.
D-031 | 2026-11-27 | M03 | Jedan helper prvo razdvaja WORK/BREAK, reže WORK po firmnoj zoni na dnevne/sedmične sliceove, pa zaokružuje svaki dio po firmnom pravilu.
D-032 | 2026-11-27 | M03 | M3 je vlasnik `workday`/`work_entry`; vlasnici M5/M10 određuju scope i isporučuju tipizirane resolvere za svoje entitete.
D-033 | 2026-11-27 | M03 | Receipt result i resolved conflict payload koriste isti per-company retention; detalji ističu, minimalni replay key/hash ostaje trajno, purge uključuje neaktivne firme; OPEN konflikt ostaje za ured.
D-034 | 2026-11-27 | M03 | Legacy receipt expiry backfill koristi `GREATEST(stari expiry, created_at + per-company rok)` i nikad ne skraćuje postojeći rok.
D-035 | 2026-11-27 | M03 | `localId` pokriva start/pause/resume/finish; identičan retry vraća isti ishod, a drugi action/payload/datum uz isti ključ daje conflict bez side-effecta.
D-036 | 2026-11-27 | M03 | Absence prije confirm/booking traži eksplicitnu WORK/ledger korekciju; potvrđen ali nezaključan izvor ostaje neizmijenjen, uz zaseban auditujući correction record i project-cost storno/zamjenu. LOCKED se ne mijenja; koristi se `workdays.revise`.
D-037 | 2026-11-27 | M03 | Praznik se predlaže po specu §1.3.15 bez automatske promjene `day_kind`; rad tog dana ostaje eksplicitni WORK s prazničnim markerom.
D-038 | 2026-11-27 | M03 | Sedmični roster prati historijske dodjele na datum rada; validan `weekStart` se normalizuje na ponedjeljak za GET/decide/lock; podrazumijevana sedmica koristi firmnu zonu.
D-039 | 2026-11-27 | M03 | M3 dnevni/sedmični read modeli i CSV sabiraju samo WORK; plaćene pauze u obračunu ostaju zasebna M6 odluka.
D-040 | 2026-11-27 | M05 | Kvar iznad praga ostaje `WAITING_APPROVAL` do završetka OWNER/ADMIN toka `machines.fault.approve`; `machines.fault.revise` ne smije postaviti `APPROVED`. Servisni nalog se otvara tek nakon tog toka.
D-041 | 2026-11-27 | M06 | Finansijski pregled PROJECT_MANAGER-a prati sesijski `PROJECTS` opseg; `COMPANY` opseg za PM i vidljivost iznosa `WORKDAY` nisu odlučeni.
D-042 | 2026-11-27 | M07 | Puni obračun s iznosima izvoze samo OWNER/ADMIN/ACCOUNTANT; PROJECT_MANAGER i SITE_SUPERVISOR mogu izvoziti samo sate, bez iznosa i satnica.
D-043 | 2026-11-27 | M06 | PROJECT_MANAGER sa sesijskim opsegom PROJECTS mijenja budžet kroz POST /api/projects/:id/budget samo za projekte iz `ctx.projectIds`; dopunjuje D-041 koji uređuje pregled.
D-044 | 2026-11-27 | M06 | KREĆEMO U KODIRANJE: 6 — vlasnik; obim P1, P2, P3, P5; P4, PM COMPANY opseg i WORKDAY iznosi nisu odobreni. (provjeriti)
D-045 | 2026-12-12 | M05 | KREĆEMO U KODIRANJE: 5 — vlasnik; obim P1, P3; P2 nije odobren.
D-046 | 2026-11-27 | M05 | KREĆEMO U KODIRANJE: 5 — vlasnik; P2 odobren pod opcijom A; "Potvrđujem: P2 je odobren pod opcijom A. Kvar ispod praga je odmah APPROVED, revise nikad ne odobrava, jednak prag ostaje >=."
D-047 | 2026-12-13 | M09 | KREĆEMO U KODIRANJE: 9 — obim: P1 (M09-F001, M09-F002, M09-F003) i P5; A0/A1 odluke ispod; P2, P3, P4, P6 NISU odobreni. Bez M6/M11/M12 koda, bez M7.
D-048 | 2026-12-20 | M08 | KREĆEMO U KODIRANJE: 8 — obim: P0, P1, P2, P3 (M08-F001, F002, F003, F004), P5 (testovi) i P6 (verifikacija M6 konverzije); P4 (naručilac/partner_roles) i P7 (podsjetnik garancije/M12) NISU odobreni. Bez M6/M11/M12 koda, bez M7.
