# M10 — Dnevnik građenja i HSE: statički audit

**Snimak:** 2026-11-27 · **Grana:** `arena/7b5ea9bf-gradix` · **HEAD na početku:** `4e1f150`.

**Normativno:** [specifikacija 10](../../specs/10-dnevnik-hse.md) §§1–5. Uvodna tvrdnja da B5.10 ne postoji zastarjela je za ovaj branch: postoje web servisi, API, migracija, ekrani i testni ankeri. Ovdje se porede pojedinačni zahtjevi, ne zaključuje se da je modul potpun.

## Opseg i dokazni standard

Statički su pregledani web dnevnik/HSE API i servisi, dozvole i opseg, F9 migracija i RLS/grants, PDF, M2 obaveza `HSE_REPORT`, M3 sync konflikt/pull, M6 BOQ veza, M12 pregled/podsjetnik i postojeći testni ankeri. `v2/apps/mobile` nije auditiran. Testovi, lint aplikacije, build, DB/RLS probe, deploy i pilot nisu pokrenuti; `COVERED` znači samo da anker postoji. Poslovni kod nije mijenjan.

## Planirano naspram postojećeg

- Migracija definiše dnevnike, stavke, revizije, zastoje, šablone, priloge i HSE zapise; dnevnik ima jedinstven `(company_id, project_id, diary_date)`, a F9 tabele imaju FORCE RLS, tenant politike i grants (`20261126100000_f9_1_dnevnik_hse/migration.sql:75-125,547-604,743-827`; `bootstrap/grants.sql:296-312`). Nije provjereno da je migracija primijenjena u runtime bazi.
- Web dnevnik prikazuje automatske radnike, mašine, ture i kvarove; potpis zamrzava `auto_snapshot`, a poslije potpisa izmjene idu kroz reviziju (`diary-service.ts:127-238,839-907,957-1029`; `dnevnik-detail-client.tsx:80-86,179-191`). Dnevni filter `unsignedOnly` koristi DB `current_date`, dok pažnja računa `companyToday` (`diary-service.ts:296-299,1037-1054`).
- Ručna stavka `BOQ` uvećava predmjer u istoj transakciji; sync dnevnika spaja prazna polja i pravi konflikt za različite vrijednosti iste sekcije (`diary-service.ts:650-718`; `r6-sync-diary.ts:173-220,320-353`). Web dozvoljava `source=HAUL` bez reference na turu, a sync ga odbija (`diary-service.ts:650-702`; `r6-sync-diary.ts:267-282`).
- Dnevnički PDF koristi firmni šablon i oznaku `DRAFT_FORMAT`; priloge štampa kao imena/status, ne kao umanjene fotografije. Automatski snapshot sadrži kvarove, a PDF nema granu za njih (`diary-pdf-service.ts:111-165,168-228`; `diary-service.ts:186-238`).
- Incident, dopuna, istraga, mjere, inspekcije, obuke, statistika i HSE PDF postoje. Incidenti imaju offline sync i potvrdu fotografija; obnova certifikata veže potvrđeni M2 prilog (`r6-sync-hse.ts:27-119`; `hse-photo-service.ts:14-29,32-92`; `hse-service.ts:721-861`). Inspekcijski prilog iz speca nije polje `InspectionInput` niti `hse_inspections` kolona (`hse-service.ts:595-603`; migracija:374-406).
- Role se razlikuju od §3: kod daje `diary.view` ACCOUNTANT-u, `diary.sign` OWNER/ADMIN-u i `hse.training.manage` OWNER/PROJECT_MANAGER-u; kod izostavlja ACCOUNTANT-a iz `hse.view` i `hse.report`, iako tekst speca za HSE kaže „svi“ uz ograničenje podataka radnika (`permissions.ts:244-259`; spec:110-111). Namjera nije potvrđena.
- `HSE_REPORT` se pravi u istoj transakciji kao prijava i nosi rok/podsjetnike `{3,1}`. Spec §2 kaže `requires_attachment=false`, ali migration i fallback ga postavljaju na `true`; M2 pravilo blokira review bez `ready` priloga (`hse-service.ts:182-213,224-268`; F9 migracija:850-904; spec 02:62).
- `authority_reported_at` postoji u šemi i čitanju, ali pretraga web izvora nije našla write path (`migration.sql:251-256`; `hse-service.ts:1173-1183,1251-1254`; `rg -n 'authority_reported_at|authorityReportedAt' v2/apps/web/src`). HSE mjera se računa kao na vrijeme samo među `DONE`, dok spec kaže „ukupno mjera“ (`site-diary-hse.ts:183-199`; spec 10:52).
- Pregled i HSE ekran pozivaju `hseAttention` iza `hse.view`; zato nedostatak dozvole za taj dashboard nije nalaz. `diaryAttention` vraća `todayMissing: 0`, ali nije pronađen caller; `reminders.scan` za HSE mjere pripada granici M12, ne ovom auditu (`pregled/page.tsx:129-137`; `ured/hse/page.tsx:34-46`; `diary-service.ts:1037-1054`).

## Privremeni nalazi

M10-F001 | S1 privremena | Sukob dnevnika nema `entity_type`/`entity_id`; M3 resolver nudi sedam M3 tipova, a pull za šefa traži WORK payload. Drugi šef nema potvrđen M10 pregled, razrješenje ni obavijest. | Dokaz: `r6-sync-diary.ts:173-183`; `r4-sync-service.ts:461-480`; `workday-resolve.ts:558-566`; `r4-foreman-pull.ts:128-145`; spec 10:62-64. | Prijedlog: M10 typed resolver i obostrana vidljivost/obavijest po D-032; testirati scope i ishod.

M10-F002 | S1 privremena | Web dnevnik samo čita `site_diary_attachments`; allowlista nema dnevnik, a HSE writer registruje samo INCIDENT. Inspekcijski `report_attachment_id` nije u inputu ni tabeli. | Dokaz: `diary-service.ts:427-435`; `attachment-access.ts:28-58`; `r6-sync-hse.ts:100-114`; `hse-service.ts:595-603`. | Prijedlog: dovršiti tenant/scope writer, download i inspekcijski dokaz; testirati upload, potvrdu i cross-tenant deny.

M10-F003 | S1 privremena | Spec traži umanjene fotografije u PDF-u, ali PDF ispisuje samo ime/status priloga. Snapshot uključuje kvarove koje ekran prikazuje, a PDF nema prikaz kvarova ni zastoja mašine. | Dokaz: spec 10:57-60; `diary-pdf-service.ts:219-225`; `diary-service.ts:186-234`; `dnevnik-detail-client.tsx:179-190`. | Prijedlog: usaglasiti PDF sadržaj i izvor fajla; dodati test sadržaja i vizuelno/strukturno provjeriti svaki podrazumijevani šablon.

M10-F004 | S1 privremena | Spec definiše `HSE_REPORT.requires_attachment=false`, a F9 migracija i fallback ga postavljaju na `true`; M2 zatim blokira review bez priloga. Efekat i namjeravani dokaz prijave inspekciji nisu potvrđeni. | Dokaz: spec 10:85; F9 migracija:850-904; `hse-service.ts:236-241`; spec 02:62. | Prijedlog: vlasnik potvrđuje politiku s M2; dodati test prijave, priloga i review stanja prije izmjene.

M10-F005 | S1 privremena | Permission kod odstupa od speca: dodatni `diary.view` za ACCOUNTANT, `diary.sign` za OWNER/ADMIN i `hse.training.manage` za OWNER/PROJECT_MANAGER; HSE prava ACCOUNTANT-a su obrnuto nejasna. | Dokaz: `permissions.ts:244-259`; spec 10:110; `rbac.integration.test.ts:269-306` provjerava podudaranje matrice s kodom, ne kod sa specom. | Prijedlog: potvrditi role po akciji; tek zatim provjeriti API, UI i opseg svakom stvarnom rolom.

M10-F006 | S1 privremena | `authority_reported_at` je čitljiv, ali u pregledanom webu nema ulaza, izmjene ni audita za vrijeme stvarne prijave inspekciji. M2 `HSE_REPORT` možda je zamišljen kao jedini dokaz, ali ta veza nije eksplicitna. | Dokaz: `migration.sql:251-256`; `hse-service.ts:1173-1183,1251-1254`; pretraga `rg -n 'authority_reported_at|authorityReportedAt' v2/apps/web/src`. | Prijedlog: odrediti vlasnika polja i vezu s M2 reviewom; testirati evidenciju datuma i audit.

M10-F007 | S1 privremena | Otkazivanje mjere i podizanje zabrane mijenjaju stanje i dodaju tekst, ali pregledani servisi ne pozivaju `writeAudit`; završetak mjere i upis inspekcije ga pozivaju. | Dokaz: `hse-service.ts:559-568,572-590,647-656,661-689`. | Prijedlog: potvrditi audit minimum za HSE odluke; testirati actor, vrijeme, razlog i transakcijski rollback.

M10-F008 | S1 privremena | HSE stopa dijeli pravovremeno završene mjere samo sa `DONE`, a §1.6/28 kaže „ukupno mjera“. Ako ukupno uključuje otvorene/otkazane mjere, prikazana stopa može biti viša od očekivane. | Dokaz: `site-diary-hse.ts:183-199`; spec 10:52; test domena `site-diary-hse.test.ts:153-164` potvrđuje samo DONE imenilac. | Prijedlog: vlasnik definiše imenilac i period; uskladiti formulu, naziv KPI-ja i testni skup.

M10-F009 | S1 privremena | HTTP stavka može poslati `source=HAUL` uz proizvoljan opis/količinu bez `haulId`; to ne potvrđuje turu, iako spec traži izvedenu količinu, a sync putanja HAUL odbija. | Dokaz: `api/site-diaries/[id]/items/route.ts:11-17,27-40`; `diary-service.ts:650-702`; `r6-sync-diary.ts:277-282`; spec 10:24-26. | Prijedlog: HAUL izvesti iz odabrane ture ili odbiti unos bez tipizirane reference; testirati bez dupliranja BOQ-a.

M10-F010 | S1 privremena | Brisanje stavke vraća BOQ količinu, ali ne povećava diary version niti objavljuje tombstone; sync prihvata nepostojeći `diaryItemId` i može ga ponovo upisati. Zastarjeli drugi uređaj/autor može vratiti obrisanu količinu. | Dokaz: `diary-service.ts:721-757`; `r6-sync-diary.ts:312-353`; `f9-sync.integration.test.ts:353-375`. | Prijedlog: dodati idempotentno brisanje/tombstone ili konflikt i verziju; testirati delete–offline retry–BOQ zbir.

M10-F011 | S2 privremena | `unsignedOnly` poredi datum s DB `current_date`, dok ostala HSE/dnevnik pažnja koristi `companyToday`; oko lokalne ponoći dva ekrana mogu različito označiti nacrt stariji od dva dana. | Dokaz: `diary-service.ts:296-299,1037-1048`; `hse-service.ts:1123-1135`. | Prijedlog: koristiti jedan firmni poslovni datum i testirati UTC/lokalne granice.

M10-F012 | S2 privremena | Kreiranje prvo radi SELECT, pa INSERT bez serijalizacije; istovremeni zahtjevi mogu pogoditi unique `(company, project, date)` i završiti generičkom greškom umjesto postojećim ID-em. Nije pronađen race test. | Dokaz: `diary-service.ts:544-569`; migracija:83-85; `api/site-diaries/route.ts:61-68`; `f9-diary-hse.integration.test.ts:248-271`. | Prijedlog: uhvatiti unique conflict i vratiti kanonski dnevnik; testirati dva paralelna POST-a.

## Granice i testni ankeri

- M10→M03: dnevnik/HSE određuje payload i scope svojih konflikata; M3 posjeduje shared cursor/conflict lifecycle. D-032 traži typed resolver ugovor za M10; ne mijenja se M3 nalaz ovim auditom.
- M10→M02: M10 otvara `HSE_REPORT`; M2 posjeduje `requires_attachment`, prilog, review i rok. M10→M05: automatski sati, ture i kvarovi su M5/M3 izvori.
- M10→M06: `BOQ` dnevnik upisuje M6 `quantity_executed`; M6 posjeduje procenat projekta i TIME aneks. M10→M12: HSE pažnja/podsjetnici i zajednički Pregled ostaju granica M12.
- Ankeri: `f9-diary-hse.integration.test.ts`, `f9-sync.integration.test.ts`, `site-diary-hse.test.ts`, `r6-diary-item-sync.test.ts`. Pokrivaju niz tokova i scope, ali nisu pokrenuti; PDF, HAUL web unos, delete retry, role/spec drift i M10 conflict resolution nemaju pronađen ciljani anker.
- Nezavisan korisnički test nije dokaz poslovne namjere gdje tekst speca ili kod dopušta dva tumačenja; otvorena pitanja su u `STATE.md` i planu.
